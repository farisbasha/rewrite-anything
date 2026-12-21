"""The Spring layer in process (no server): order of checks, headers and bodies the judge compares."""

import asyncio
import os
import re
import tempfile

os.environ.setdefault("DB_PATH", os.path.join(tempfile.mkdtemp(), "dev.db"))

from app.main import app  # noqa: E402


def call(method, target, headers=None, body=b""):
    path, _, qs = target.partition("?")
    scope = {
        "type": "http", "http_version": "1.1", "method": method, "scheme": "http", "path": path, "raw_path": path.encode(),
        "query_string": qs.encode(), "root_path": "", "server": ("127.0.0.1", 8080), "client": ("127.0.0.1", 1),
        "headers": [(b"host", b"127.0.0.1:8080")] + [(k.lower().encode(), v.encode()) for k, v in (headers or {}).items()],
    }
    sent = iter([{"type": "http.request", "body": body, "more_body": False}])
    out = {"headers": [], "body": b""}

    async def receive():
        return next(sent, {"type": "http.disconnect"})

    async def send(m):
        if m["type"] == "http.response.start":
            out["status"] = m["status"]
            out["headers"] = [(k.decode().lower(), v.decode()) for k, v in m["headers"]]
        else:
            out["body"] += m.get("body", b"")

    asyncio.run(app(scope, receive, send))
    return out


def h(r, name):
    return [v for k, v in r["headers"] if k == name]


JSON = {"Content-Type": "application/json"}


def test_firewall_and_tomcat_answer_bare():
    r = call("GET", "/articles/x;y")
    assert r["status"] == 401 and r["headers"] == [] and r["body"] == b""
    r = call("GET", "/articles/edge%2Farticle")
    assert r["status"] == 400 and h(r, "content-language") == ["en"] and not h(r, "vary")


def test_anonymous_gate_before_routing():
    for m, p in [("GET", "/user"), ("GET", "/no-such-route"), ("PATCH", "/tags"), ("HEAD", "/tags"), ("GET", "/tags/")]:
        r = call(m, p)
        assert r["status"] == 401, (m, p)
        assert h(r, "expires") == ["0"] and len(h(r, "vary")) == 3
    assert call("GET", "/tags")["status"] == 200


def test_flow():
    r = call("POST", "/users", JSON, b'{"user":{"username":"ann","email":"ann@x.test","password":12345}}')
    assert r["status"] == 201, r
    assert h(r, "content-type") == ["application/json"]
    tok = re.search(rb'"token":"([^"]+)"', r["body"]).group(1).decode()
    auth = {"Authorization": f"Token {tok}"}
    r = call("POST", "/users/login", JSON, b'{"user":{"email":"ann@x.test","password":"12345"}} trailing')
    assert r["status"] == 200, r
    r = call("POST", "/articles", {**auth, **JSON}, b'{"article":{"title":"Hello, World","description":"d","body":"b","tagList":["dragons","training","coffee"]}}')
    assert r["status"] == 200, r
    assert b'"tagList":["coffee","training","dragons"]' in r["body"]
    assert b'"slug":"hello-world"' in r["body"]
    r = call("GET", "/articles?limit=0x1", auth)
    assert r["status"] == 200 and b'"articlesCount":1' in r["body"], r
    r = call("GET", "/articles/hello-world")
    assert b'"favoritesCount":0' in r["body"]
    r = call("GET", "/articles/feed", auth)
    assert r["status"] == 200 and r["body"] == b'{"articles":[],"articlesCount":0}', r
    r = call("PATCH", "/tags", auth)
    assert r["status"] == 405 and h(r, "allow") == ["GET"] and r["body"] == b""
    r = call("GET", "/nope", auth)
    assert r["status"] == 404 and b'"path":"/nope"' in r["body"] and b"message" not in r["body"]
    r = call("POST", "/users", {"Content-Type": "text/plain"}, b"{}")
    assert r["status"] == 415 and h(r, "accept") == ["application/json, application/*+json"]
    r = call("POST", "/users", JSON, b"{not json")
    assert r["status"] == 400 and r["body"] == b""
    r = call("POST", "/users", JSON, b'{"user":{"username":"\xc2\xa0","email":"nb@x.test","password":"p"}}')
    assert r["status"] == 201, r
    r = call("OPTIONS", "/user", {"Origin": "https://app.example.test", "Access-Control-Request-Method": "PUT", "Access-Control-Request-Headers": "Content-Type, X-Requested-With"})
    assert r["status"] == 200 and h(r, "access-control-allow-headers") == ["Content-Type"]
    r = call("OPTIONS", "/tags", {"Origin": "https://app.example.test", "Access-Control-Request-Method": "TRACE"})
    assert r["status"] == 403 and r["body"] == b"Invalid CORS request" and not h(r, "content-type")


def test_head_slash_and_options():
    r = call("POST", "/users", JSON, b'{"user":{"username":"hd","email":"hd@x.test","password":"p"}}')
    tok = re.search(rb'"token":"([^"]+)"', r["body"]).group(1).decode()
    auth = {"Authorization": f"Token {tok}"}
    r = call("HEAD", "/tags", auth)
    assert r["status"] == 200 and r["body"] == b""
    assert call("GET", "/tags/", auth)["status"] == 200
    r = call("OPTIONS", "/users")
    assert r["status"] == 200 and h(r, "allow") == ["POST,OPTIONS"]
    r = call("GET", "/Tags", auth)
    assert r["status"] == 404
