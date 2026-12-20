"""What Express 5 does around the original's handlers, as one ASGI layer in front of FastAPI.

In the order the original's `index.js` sets it up: the `X-Powered-By` header, `cors()` (its header on every answer, every
OPTIONS answered here with 204), `express.json()` (body-parser 2: parsed before routing, so a bad body is a 500 even on
an unknown route), then Express's router: routes in registration order, literal segments without case, one optional
trailing slash, parameters decoded with decodeURIComponent, a method no route has answered with finalhandler's HTML 404,
HEAD running the GET route, and `res.send`'s weak ETag with its 304.

Starlette's router is case-sensitive, redirects a trailing slash with 307, answers a known path with another method
with 405, and sees a path that uvicorn already decoded. So this layer decides which route answers, and hands FastAPI the
route's own path with the parameters (decoded here) in `request.state.express`. Starlette never sees a request no
route takes.
"""

from __future__ import annotations

import base64
import hashlib
import html
import re
import zlib
from dataclasses import dataclass
from urllib.parse import quote, unquote, unquote_to_bytes

from . import v8json
from .js import UNDEFINED, AppError, JSError, stringify


@dataclass(frozen=True)
class Route:
    method: str
    pattern: str  # Express's path, as mounted (`app.use("/api/articles", router)` + `router.get("/:slug")`)

    @property
    def fastapi_path(self) -> str:
        return re.sub(r":(\w+)", r"{\1}", self.pattern)


# index.js and routes/*, in registration order: Express tries them in this order.
ROUTES = [
    Route("GET", "/"),
    Route("POST", "/api/users"),
    Route("POST", "/api/users/login"),
    Route("GET", "/api/user"),
    Route("PUT", "/api/user"),
    Route("GET", "/api/articles"),
    Route("POST", "/api/articles"),
    Route("GET", "/api/articles/feed"),
    Route("GET", "/api/articles/:slug"),
    Route("PUT", "/api/articles/:slug"),
    Route("DELETE", "/api/articles/:slug"),
    Route("POST", "/api/articles/:slug/favorite"),
    Route("DELETE", "/api/articles/:slug/favorite"),
    Route("GET", "/api/articles/:slug/comments"),
    Route("POST", "/api/articles/:slug/comments"),
    Route("DELETE", "/api/articles/:slug/comments/:commentId"),
    Route("GET", "/api/profiles/:username"),
    Route("POST", "/api/profiles/:username/follow"),
    Route("DELETE", "/api/profiles/:username/follow"),
    Route("GET", "/api/tags"),
]


class DecodeError(Exception):
    pass


def decode_param(raw: str) -> str:
    """The router's decodeParam: decodeURIComponent, which fails on a malformed escape or bytes that are not UTF-8
    (urllib's unquote would keep the first and replace the second)."""
    if "%" not in raw:
        return raw
    if re.search(r"%(?![0-9A-Fa-f]{2})", raw):
        raise DecodeError(f"Failed to decode param '{raw}'")
    try:
        return unquote_to_bytes(raw).decode("utf-8")
    except UnicodeDecodeError:
        raise DecodeError(f"Failed to decode param '{raw}'") from None


def match(pattern: str, path: str) -> dict | None:
    """Express 5 path matching on the raw path: literals without case, `:name` one non-empty segment, one optional
    trailing slash. Returns the raw parameters, or None."""
    if len(path) > 1 and path.endswith("/"):
        path = path[:-1]
    if pattern == "/":
        return {} if path == "/" else None
    ps, xs = pattern.split("/"), path.split("/")
    if len(ps) != len(xs):
        return None
    params = {}
    for p, x in zip(ps, xs):
        if p.startswith(":"):
            if x == "":
                return None
            params[p[1:]] = x
        elif p.lower() != x.lower():
            return None
    return params


def query_parse(qs: str) -> dict:
    """Express 5's "simple" query parser (node's querystring): `+` is a space, a repeated key gives an array, a broken
    escape stays as it is and bytes that are not UTF-8 become U+FFFD."""
    out: dict = {}
    if not qs:
        return out
    for i, part in enumerate(qs.split("&")):
        if i >= 1000:  # maxKeys
            break
        if part == "":
            continue
        k, _, v = part.partition("=")
        k = unquote(k.replace("+", " "), errors="replace")
        v = unquote(v.replace("+", " "), errors="replace")
        if k in out:
            out[k] = (out[k] if isinstance(out[k], list) else [out[k]]) + [v]
        else:
            out[k] = v
    return out


_TOKEN = r"[!#$%&'*+.^_`|~0-9A-Za-z-]+"
_TYPE = re.compile(rf"^{_TOKEN}/{_TOKEN}$")
_PARAM = re.compile(
    rf"; *({_TOKEN}) *= *(\"(?:[\x0b\x20\x21\x23-\x5b\x5d-\x7e\x80-\xff]|\\[\x0b\x20-\xff])*\"|{_TOKEN}) *"
)


def content_type(value: str | None):
    """The `content-type` package's parse (strict): (type, parameters), or None when it would throw."""
    if not value:
        return None
    i = value.find(";")
    typ = (value[:i] if i != -1 else value).strip().lower()
    if not _TYPE.match(typ):
        return None
    params = {}
    if i != -1:
        pos = i
        while pos < len(value):
            m = _PARAM.match(value, pos)
            if not m or m.start() != pos:
                return None
            pos = m.end()
            v = m.group(2)
            if v.startswith('"'):
                v = re.sub(r"\\([\x0b\x20-\xff])", r"\1", v[1:-1])
            params[m.group(1).lower()] = v
    return typ, params


_CODECS = {"utf-8": "utf-8", "utf8": "utf-8", "utf-16le": "utf-16-le", "utf-16be": "utf-16-be", "utf-16": "utf-16"}


def parse_body(headers: dict, raw: bytes):
    """express.json() with body-parser 2's defaults (limit 100kb, strict, type application/json, inflate)."""
    if "transfer-encoding" not in headers and "content-length" not in headers:
        return UNDEFINED
    ct = content_type(headers.get("content-type"))
    if ct is None or ct[0] != "application/json":
        return UNDEFINED
    charset = ct[1].get("charset", "").lower() or "utf-8"
    if not charset.startswith("utf-"):
        raise JSError(f'unsupported charset "{charset.upper()}"')
    enc = headers.get("content-encoding", "identity").lower()
    if enc == "gzip":
        raw = zlib.decompress(raw, 16 + zlib.MAX_WBITS)
    elif enc == "deflate":
        raw = zlib.decompress(raw)
    elif enc != "identity":
        raise JSError(f'unsupported content encoding "{enc}"')
    if len(raw) > 102400:
        raise JSError("request entity too large")
    if charset not in _CODECS:
        raise JSError(f'unsupported charset "{charset.upper()}"')
    text = raw.decode(_CODECS[charset], "replace").removeprefix("\ufeff")  # iconv-lite strips the BOM
    return v8json.parse_body(text)


def error_body(message: str) -> bytes:
    """The original's errorHandler body."""
    return stringify({"errors": {"body": [message]}}).encode("utf-8", "surrogatepass")


def etag(body: bytes) -> str:
    """The `etag` package's weak tag, as `res.send` sets it."""
    digest = base64.b64encode(hashlib.sha1(body).digest()).decode()[:27]
    return f'W/"{len(body):x}-{digest}"'


def fresh(req_headers: dict, tag: str) -> bool:
    """The `fresh` package: If-None-Match against the ETag, Cache-Control: no-cache forces a full answer."""
    inm = req_headers.get("if-none-match")
    if not inm or re.search(r"(?:^|,)\s*?no-cache\s*?(?:,|$)", req_headers.get("cache-control", "")):
        return False
    if inm.strip() == "*":
        return True
    strip = lambda t: t[2:] if t.startswith("W/") else t  # noqa: E731
    return any(strip(t.strip()) == strip(tag) for t in inm.split(","))


_ENCODE = re.compile(r"(?:[^\x21\x23-\x3B\x3D\x3F-\x5F\x61-\x7A\x7C\x7E]|%(?:[^0-9A-Fa-f]|[0-9A-Fa-f][^0-9A-Fa-f]|$))+")


def encode_url(s: str) -> str:
    """The `encodeurl` package: escape what is not allowed in a URL, keep valid escapes."""
    return _ENCODE.sub(lambda m: quote(m.group(0), safe="!#$&'()*+,-./:;=?@[]_~"), s)


def not_found_page(method: str, path: str) -> bytes:
    """finalhandler's page for a request no route answers."""
    msg = html.escape(f"Cannot {method} {encode_url(path)}", quote=True).replace("&#x27;", "&#39;")
    return (
        '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>Error</title>\n</head>\n<body>\n'
        f"<pre>{msg}</pre>\n</body>\n</html>\n"
    ).encode()


JSON_TYPE = b"application/json; charset=utf-8"


class ExpressLayer:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        headers: dict[str, str] = {}
        for k, v in scope["headers"]:
            headers.setdefault(k.decode("latin-1").lower(), v.decode("latin-1"))
        method = scope["method"]
        base = [(b"x-powered-by", b"Express"), (b"access-control-allow-origin", b"*")]

        async def reply(status: int, body: bytes, extra=(), json_etag=True):
            hs = list(base) + list(extra)
            if json_etag:
                tag = etag(body)
                hs.append((b"etag", tag.encode()))
                if method in ("GET", "HEAD") and (200 <= status < 300 or status == 304) and fresh(headers, tag):
                    status, body = 304, b""
                    hs = [h for h in hs if h[0] not in (b"content-type", b"content-length")]
            if status != 304:
                hs.append((b"content-length", str(len(body)).encode()))
            await send({"type": "http.response.start", "status": status, "headers": hs})
            await send({"type": "http.response.body", "body": b"" if method == "HEAD" else body})

        # cors(): every OPTIONS request is a preflight answered here
        if method == "OPTIONS":
            extra = [(b"access-control-allow-methods", b"GET,HEAD,PUT,PATCH,POST,DELETE"), (b"vary", b"Access-Control-Request-Headers")]
            if headers.get("access-control-request-headers"):
                extra.append((b"access-control-allow-headers", headers["access-control-request-headers"].encode("latin-1")))
            return await reply(204, b"", extra, json_etag=False)

        chunks = []
        while True:
            msg = await receive()
            chunks.append(msg.get("body", b""))
            if not msg.get("more_body"):
                break
        raw_body = b"".join(chunks)
        try:
            body = parse_body(headers, raw_body)
        except (JSError, zlib.error) as e:
            return await reply(500, error_body(getattr(e, "message", str(e))), [(b"content-type", JSON_TYPE)])

        path = scope.get("raw_path", scope["path"].encode()).decode("latin-1").split("?", 1)[0]
        route_method = "GET" if method == "HEAD" else method
        chosen, params, layer_error = None, None, None
        for rt in ROUTES:
            raw_params = match(rt.pattern, path)
            if raw_params is None:
                continue
            try:
                decoded = {k: decode_param(v) for k, v in raw_params.items()}
            except DecodeError as e:
                layer_error = layer_error or e  # Express decodes when the path matches, before it looks at the method
                continue
            if layer_error or rt.method != route_method:
                continue
            chosen, params = rt, decoded
            break
        if chosen is None and layer_error is None and len(path) > 1:
            # app.get("/*any"): the splat is decoded segment by segment for every method
            try:
                for seg in path[1:].rstrip("/").split("/") if path != "/" else []:
                    decode_param(seg)
            except DecodeError as e:
                layer_error = e
        if layer_error is not None:
            return await reply(500, error_body(str(layer_error)), [(b"content-type", JSON_TYPE)])
        if chosen is None:
            if route_method == "GET" and path != "/":
                return await reply(404, error_body("Not found"), [(b"content-type", JSON_TYPE)])
            page = not_found_page(method, path)
            extra = [
                (b"content-security-policy", b"default-src 'none'"),
                (b"x-content-type-options", b"nosniff"),
                (b"content-type", b"text/html; charset=utf-8"),
            ]
            return await reply(404, page, extra, json_etag=False)

        inner_path = chosen.pattern
        for k, v in params.items():
            inner_path = inner_path.replace(f":{k}", quote(v, safe=""), 1)
        qs = scope.get("query_string", b"").decode("latin-1")
        state = dict(scope.get("state") or {})
        state["express"] = {"params": params, "body": body, "query": query_parse(qs), "method": method}
        inner = dict(scope, method=route_method, path=inner_path, raw_path=inner_path.encode(), state=state)

        start: dict = {}
        out: list[bytes] = []

        async def capture(message):
            if message["type"] == "http.response.start":
                start.update(message)
            elif message["type"] == "http.response.body":
                out.append(message.get("body", b""))

        async def replay():
            return {"type": "http.request", "body": raw_body, "more_body": False}

        await self.app(inner, replay, capture)
        status = start.get("status", 500)
        resp_headers = [h for h in start.get("headers", []) if h[0].lower() != b"content-length"]
        await reply(status, b"".join(out), resp_headers)


__all__ = ["ExpressLayer", "ROUTES", "Route", "AppError"]
