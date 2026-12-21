"""What Spring answers before and around the original's controllers, as one raw ASGI layer in front of FastAPI.

In the original's order, outermost first: Tomcat (an encoded slash or backslash is its own HTML 400) and
StrictHttpFirewall (a 401 with nothing else); Spring Security's HeaderWriterFilter (six headers on every other answer);
CorsFilter (`Vary` on every answer, preflights and refusals answered here); JwtTokenFilter (a valid token of an existing
user, else anonymous); the URL rules of WebSecurityConfig (anonymous and not permitted: 401, unknown routes included);
then Spring MVC: OPTIONS with `Allow`, HEAD as GET, one trailing slash ignored, 405 with `Allow`, Spring Boot's 404
page. FastAPI only sees a request a controller method takes, on its own path, as GET for a HEAD.

Starlette would answer much of this differently (CORSMiddleware passes a request without `Origin`, its router answers
405 with a JSON body and redirects a trailing slash, FastAPI's HTTPBearer wants `Bearer`), so none of them is used.
Rules: packs/spring-to-fastapi/mappings.
"""

from __future__ import annotations

import logging
import re
import unicodedata
from dataclasses import dataclass, field
from urllib.parse import unquote, unquote_to_bytes

from fastapi import Request, Response
from fastapi.routing import APIRoute

from . import auth, jackson
from .java import boot_timestamp, parse_spring_int

log = logging.getLogger("port")

# ---- the controller methods of the original (api/*.java): also what 405 (with Allow) and OPTIONS answer from ----

ROUTES: list[tuple[str, str]] = [
    ("POST", "/users"),
    ("POST", "/users/login"),
    ("GET", "/user"),
    ("PUT", "/user"),
    ("POST", "/articles"),
    ("GET", "/articles"),
    ("GET", "/articles/feed"),
    ("GET", "/articles/{slug}"),
    ("PUT", "/articles/{slug}"),
    ("DELETE", "/articles/{slug}"),
    ("POST", "/articles/{slug}/favorite"),
    ("DELETE", "/articles/{slug}/favorite"),
    ("POST", "/articles/{slug}/comments"),
    ("GET", "/articles/{slug}/comments"),
    ("DELETE", "/articles/{slug}/comments/{id}"),
    ("GET", "/profiles/{username}"),
    ("POST", "/profiles/{username}/follow"),
    ("DELETE", "/profiles/{username}/follow"),
    ("GET", "/tags"),
]


def matches(pattern: str, path: str) -> bool:
    """A raw path against a route pattern: a `{name}` is one non-empty segment, literals are case-sensitive."""
    ps, xs = pattern.split("/"), path.split("/")
    if len(ps) != len(xs):
        return False
    return all(x != "" if p.startswith("{") else p == x for p, x in zip(ps, xs))


def allowed_methods(path: str) -> list[str]:
    return [m for m, p in ROUTES if matches(p, path)]


# ---- what Spring answers when it stops a request ----


class SpringFail(Exception):
    """A stop the original answers itself: a status, headers, and a body or Spring Boot's error page."""

    def __init__(self, status: int, body=None, headers: dict | None = None, boot_error: bool = False):
        super().__init__(status)
        self.status, self.body, self.headers, self.boot_error = status, body, headers or {}, boot_error


def boot_error(status: int) -> SpringFail:
    """`response.sendError(status)`: the container renders Spring Boot's error JSON."""
    return SpringFail(status, boot_error=True)


def bad_request() -> SpringFail:
    return SpringFail(400)


def not_found() -> SpringFail:
    return boot_error(404)


def forbidden() -> SpringFail:
    return boot_error(403)


def unsupported_media_type() -> SpringFail:
    return SpringFail(415, headers={"Accept": "application/json, application/*+json"})


REASON = {400: "Bad Request", 403: "Forbidden", 404: "Not Found", 405: "Method Not Allowed", 500: "Internal Server Error"}


def json_response(status: int, body) -> Response:
    """Spring's Jackson converter: `application/json`, no charset parameter."""
    return Response(jackson.write(body), status, media_type="application/json")


def fail_response(f: SpringFail, raw_path: str) -> Response:
    """Spring Boot's error page has no `message` (server.error.include-message=never); its path is the raw URI."""
    if f.boot_error:
        body = {"timestamp": boot_timestamp(), "status": f.status, "error": REASON.get(f.status, "Error"), "path": raw_path}
        resp = json_response(f.status, body)
    elif f.body is not None:
        resp = json_response(f.status, f.body)
    else:
        resp = Response(status_code=f.status)
    for k, v in f.headers.items():
        resp.headers[k] = v
    return resp


class FieldErrors:
    """`{"errors": {"field": ["message", ...]}}` with 422 (ErrorResourceSerializer), fields in the order they failed."""

    def __init__(self):
        self.errors: dict[str, list[str]] = {}

    def add(self, name: str, message: str) -> None:
        self.errors.setdefault(name, []).append(message)

    def __bool__(self) -> bool:
        return bool(self.errors)

    def fail(self) -> SpringFail:
        return SpringFail(422, {"errors": self.errors})


# ---- the request as the controllers see it ----


@dataclass
class Call:
    """What the layer hands a controller: the principal, the Authorization header, the raw path and the query."""

    user: auth.User | None
    authorization: str | None
    raw_path: str
    query: dict[str, list[str]]
    method: str
    headers: dict[str, str] = field(default_factory=dict)


def call_of(request: Request) -> Call:
    return request.state.spring


def query_parse(qs: str) -> dict[str, list[str]]:
    """Tomcat's query parameters: `+` is a space, `%XX` as UTF-8, a repeated name keeps every value in order."""
    out: dict[str, list[str]] = {}
    for part in qs.split("&"):
        if part == "":
            continue
        k, _, v = part.partition("=")
        k = unquote(k.replace("+", " "), errors="replace")
        v = unquote(v.replace("+", " "), errors="replace")
        out.setdefault(k, []).append(v)
    return out


def query_value(call: Call, name: str) -> str | None:
    """`@RequestParam String`: absent is None, a repeated parameter is joined with commas."""
    vs = call.query.get(name)
    return None if vs is None else ",".join(vs)


def int_param(call: Call, name: str, fallback: int) -> int:
    """`@RequestParam(defaultValue = ...) int`: the first of repeated values, `""` is the default, else Spring's
    conversion or 400."""
    vs = call.query.get(name)
    if not vs or vs[0] == "":
        return fallback
    n = parse_spring_int(vs[0])
    if n is None:
        raise bad_request()
    return n


# ---- @RequestBody ----

STRING, STRING_LIST = "string", "string-list"
_MEDIA = re.compile(r"^[ \t\n\r\f\v]*([^/ \t\n\r\f\v;,]+)/([^/ \t\n\r\f\v;,]+)[ \t\n\r\f\v]*(;.*)?$", re.S)


def _is_json(typ: str, sub: str) -> bool:
    return typ == "application" and (sub == "json" or (len(sub) > 5 and sub.endswith("+json")))


def _form_unescape(s: str) -> str:
    """`+` is a space, a bad `%` escape stays as written, bytes decode as UTF-8."""
    return unquote_to_bytes(s.replace("+", " ")).decode("utf-8", "replace") if "%" in s else s.replace("+", " ")


def _unprintable(s: str) -> bool:
    """StrictHttpFirewall's test on parameter names and values: control characters and unassigned code points."""
    return any(unicodedata.category(c) in ("Cc", "Cn") for c in s)


def _reject_unprintable_form_fields(raw: bytes) -> None:
    """For a form POST, Tomcat parses the body into request parameters and StrictHttpFirewall refuses names and values
    with control or unassigned characters: pretty-printed JSON sent as a form has a newline in its first name, a 500."""
    for pair in raw.decode("utf-8", "replace").split("&"):
        if pair == "":
            continue
        k, _, v = pair.partition("=")
        if _unprintable(_form_unescape(k)) or _unprintable(_form_unescape(v)):
            raise boot_error(500)


def read_bean(call: Call, raw: bytes, root: str, fields: dict[str, str]) -> dict:
    """`@RequestBody` with UNWRAP_ROOT_VALUE: the media type (415, or 400 for no type and no body), then Jackson reads
    one root object named `root`; anything Jackson refuses is a 400 with no body. A key is present only when the
    client sent it."""
    ct = call.headers.get("content-type")
    if ct is None:
        raise bad_request() if raw == b"" else unsupported_media_type()
    m = _MEDIA.match(ct)
    if m and m[1].lower() == "application" and m[2].lower() == "x-www-form-urlencoded" and call.method == "POST":
        _reject_unprintable_form_fields(raw)
    if not m or not _is_json(m[1].lower(), m[2].lower()):
        raise unsupported_media_type()
    if raw == b"":
        raise bad_request()
    try:
        inner = jackson.read_root(raw, root)
        out = {}
        for name, kind in fields.items():
            if name in inner:
                v = inner[name]
                out[name] = jackson.coerce_string(v) if kind == STRING else jackson.coerce_string_list(v)
        return out
    except jackson.NotReadable:
        raise bad_request() from None


async def raw_body(request: Request) -> bytes:
    """The request body as bytes, read in the route (after the security rules), as `@RequestBody` does."""
    return await request.body()


class SpringRoute(APIRoute):
    """Every error of a controller is answered inside the route: a SpringFail as Spring would, anything else as Spring
    Boot's 500 page. (A handler for Exception on the FastAPI app answers from Starlette's outermost middleware.)"""

    def get_route_handler(self):
        handler = super().get_route_handler()

        async def run(request: Request) -> Response:
            try:
                return await handler(request)
            except SpringFail as f:
                return fail_response(f, request.state.spring.raw_path)
            except Exception as e:  # noqa: BLE001: the original answers every other failure with its 500 page
                if type(e).__module__.startswith(("fastapi", "starlette")):
                    raise  # FastAPI's own answers; the port never raises them, a port that does shows in the proof
                log.exception("request failed")
                return fail_response(boot_error(500), request.state.spring.raw_path)

        return run


# ---- before the filter chain ----

# Tomcat refuses an encoded slash or backslash itself (ALLOW_ENCODED_SLASH and ALLOW_BACKSLASH are off by default).
TOMCAT_BLOCKED = ("%2f", "%2F", "%5c", "%5C")
# StrictHttpFirewall (Spring Security 5.6 defaults): a refused request ends on the error dispatch, which the URL rules
# stop with a 401 and no body.
FIREWALL_BLOCKED = (";", "%3b", "%3B", "\\", "%25", "%2e", "%2E", "%00", "//")

TOMCAT_400 = (
    '<!doctype html><html lang="en"><head><title>HTTP Status 400 – Bad Request</title><style type="text/css">'
    "body {font-family:Tahoma,Arial,sans-serif;} h1, h2, h3, b {color:white;background-color:#525D76;} "
    "h1 {font-size:22px;} h2 {font-size:16px;} h3 {font-size:14px;} p {font-size:12px;} a {color:black;} "
    ".line {height:1px;background-color:#525D76;border:none;}</style></head><body><h1>HTTP Status 400 – Bad Request"
    "</h1></body></html>"
).encode()

# HeaderWriterFilter's defaults (Spring Security 5.6): on every answer of the filter chain, error pages included.
SECURITY_HEADERS = [
    (b"cache-control", b"no-cache, no-store, max-age=0, must-revalidate"),
    (b"pragma", b"no-cache"),
    (b"expires", b"0"),
    (b"x-content-type-options", b"nosniff"),
    (b"x-xss-protection", b"1; mode=block"),
    (b"x-frame-options", b"DENY"),
]

# ---- CorsFilter with DefaultCorsProcessor, as WebSecurityConfig.corsConfigurationSource configures it ----

CORS_METHODS = ["HEAD", "GET", "POST", "PUT", "DELETE", "PATCH"]
CORS_HEADERS = ["Authorization", "Cache-Control", "Content-Type"]
KNOWN_METHODS = {"GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "TRACE"}  # HttpMethod.resolve


def _same_origin(host: str | None, origin: str) -> bool:
    """CorsUtils.isCorsRequest's test, negated: scheme, host and port of Origin equal those of the request."""
    m = re.fullmatch(r"http://([^/:?#]+)(?::(\d+))?/?", origin)
    if not m or host is None:
        return False
    req_host, _, req_port = host.rpartition(":") if ":" in host else (host, "", "80")
    return m[1] == req_host and (m[2] or "80") == req_port


def _root_or_below(p: str, path: str) -> bool:
    return path == p or path.startswith(p + "/")


def permitted_anonymously(method: str, path: str) -> bool:
    """`authorizeRequests()` of WebSecurityConfig, on the raw path and the method as sent (a HEAD is not a GET)."""
    if method == "OPTIONS":
        return True
    if _root_or_below("/graphiql", path) or _root_or_below("/graphql", path):
        return True
    if method == "GET" and path == "/articles/feed":
        return False
    if method == "POST" and path in ("/users", "/users/login"):
        return True
    return method == "GET" and (_root_or_below("/articles", path) or _root_or_below("/profiles", path) or path == "/tags")


def _clean(path: str) -> bool:
    """Go's path.Clean would leave it as it is: no empty, `.` or `..` segment, no trailing slash."""
    if path == "/":
        return True
    segs = path.split("/")[1:]
    return all(s not in ("", ".", "..") for s in segs)


def with_headers(send, extra: list[tuple[bytes, bytes]]):
    """`send` that adds headers to the response start (a filter that writes headers around the rest of the chain)."""

    async def wrapped(message):
        if message["type"] == "http.response.start":
            message = dict(message, headers=list(extra) + list(message.get("headers", [])))
        await send(message)

    return wrapped


async def respond(send, status: int, body: bytes = b"", headers=()):
    await send({"type": "http.response.start", "status": status, "headers": list(headers)})
    await send({"type": "http.response.body", "body": body})


async def respond_fail(send, f: SpringFail, raw_path: str):
    resp = fail_response(f, raw_path)
    await respond(send, resp.status_code, resp.body, [h for h in resp.raw_headers if h[0] != b"content-length"])


def raw_path_of(scope) -> str:
    """The path as the client sent it, still encoded, without the query (what Tomcat and Spring Security look at)."""
    return scope.get("raw_path", scope["path"].encode()).decode("latin-1").split("?", 1)[0]


def first_headers(scope) -> dict[str, str]:
    headers: dict[str, str] = {}
    for k, v in scope["headers"]:
        headers.setdefault(k.decode("latin-1").lower(), v.decode("latin-1"))
    return headers


class SpringCors:
    """Spring Security's CorsFilter with DefaultCorsProcessor, as WebSecurityConfig.corsConfigurationSource configures
    it: `Vary` on every answer, a cross-origin preflight answered here (allowed headers are the requested ones that
    are configured), a refusal is 403 `Invalid CORS request` with no content type."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        send = with_headers(send, [(b"vary", b"Origin"), (b"vary", b"Access-Control-Request-Method"), (b"vary", b"Access-Control-Request-Headers")])
        headers = first_headers(scope)
        method = scope["method"]
        origin = headers.get("origin")
        if origin is None or _same_origin(headers.get("host"), origin):
            return await self.app(scope, receive, send)
        refuse = b"Invalid CORS request"
        acrm = headers.get("access-control-request-method")
        preflight = method == "OPTIONS" and acrm is not None
        if origin.strip() == "":
            return await respond(send, 403, refuse)
        asked = acrm if preflight else method
        if asked not in KNOWN_METHODS or asked not in CORS_METHODS:
            return await respond(send, 403, refuse)
        allowed: list[str] = []
        if preflight:
            requested = [h.strip() for v in _all(scope, b"access-control-request-headers") for h in v.split(",")]
            requested = [h for h in requested if h]
            allowed = [h for h in requested if any(h.lower() == a.lower() for a in CORS_HEADERS)]
            if requested and not allowed:
                return await respond(send, 403, refuse)
        send = with_headers(send, [(b"access-control-allow-origin", b"*")])
        if not preflight:
            return await self.app(scope, receive, send)
        extra = [(b"access-control-allow-methods", ",".join(CORS_METHODS).encode())]
        if allowed:
            extra.append((b"access-control-allow-headers", ", ".join(allowed).encode("latin-1")))
        return await respond(send, 200, b"", extra)


class SpringLayer:
    """Tomcat and StrictHttpFirewall, then HeaderWriterFilter around CorsFilter around the rest of the chain."""

    def __init__(self, app, store):
        self.app, self.store = app, store
        self.cors = SpringCors(self.secured)

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        if scope["method"] == "HEAD":  # Tomcat answers a HEAD without the body it would send for GET
            send = _without_body(send)
        raw = raw_path_of(scope)
        bare = send
        # Tomcat and StrictHttpFirewall: before every filter, so no security headers and no Vary
        if any(s in raw for s in TOMCAT_BLOCKED):
            # ErrorReportValve sets the locale from the request (none sent: the server default, en)
            return await respond(bare, 400, TOMCAT_400, [(b"content-type", b"text/html;charset=utf-8"), (b"content-language", b"en")])
        if any(s in raw for s in FIREWALL_BLOCKED) or any(s in (".", "..") for s in raw.split("/")):
            return await respond(bare, 401)
        await self.cors(scope, receive, with_headers(send, SECURITY_HEADERS))

    async def secured(self, scope, receive, send):
        """JwtTokenFilter, the URL rules, then Spring MVC's dispatch."""
        method, raw = scope["method"], raw_path_of(scope)
        headers = first_headers(scope)
        authorization = headers.get("authorization")
        try:
            user = auth.authenticate(self.store, authorization)
        except Exception:  # noqa: BLE001: a failing lookup is Spring Boot's 500 page
            log.exception("token filter failed")
            return await respond_fail(send, boot_error(500), raw)
        # anonymous and not permitted is a 401 on every path, unknown routes and wrong methods included
        if user is None and not permitted_anonymously(method, raw):
            return await respond(send, 401)

        # OPTIONS on a route of the original is 200 with Allow (GET adds HEAD, OPTIONS always)
        if method == "OPTIONS":
            known = allowed_methods(raw)
            if known:
                listed = (["GET", "HEAD"] if "GET" in known else []) + known + ["OPTIONS"]
                return await respond(send, 200, b"", [(b"allow", ",".join(dict.fromkeys(listed)).encode())])

        # one trailing slash matches the route without it; HEAD runs the GET route
        routed = raw[:-1] if len(raw) > 1 and raw.endswith("/") else raw
        route_method = "GET" if method == "HEAD" else method
        if _clean(routed) and any(m == route_method and matches(p, routed) for m, p in ROUTES):
            call = Call(
                user=user,
                authorization=authorization,
                raw_path=raw,
                query=query_parse(scope.get("query_string", b"").decode("latin-1")),
                method=method,
                headers=headers,
            )
            state = dict(scope.get("state") or {}, spring=call)
            inner = dict(scope, method=route_method, path=unquote(routed, errors="replace"), raw_path=routed.encode("latin-1"), state=state)
            return await self.app(inner, receive, send)

        # no controller for this method: 405 with Allow and no body when the path exists, else Spring Boot's 404 page
        known = allowed_methods(routed)
        if known:
            return await respond_fail(send, SpringFail(405, headers={"Allow": ",".join(known)}), raw)
        return await respond_fail(send, not_found(), raw)


def _without_body(send):
    async def wrapped(message):
        if message["type"] == "http.response.body":
            message = dict(message, body=b"")
        await send(message)

    return wrapped


def _all(scope, name: bytes) -> list[str]:
    return [v.decode("latin-1") for k, v in scope["headers"] if k.lower() == name]
