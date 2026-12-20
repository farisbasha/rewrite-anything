"""jsonwebtoken 9 with a string secret, as the original uses it: sign HS256 with {username, email, iat}, verify with the
HS algorithms. The error texts are the original's 500 bodies, so PyJWT (other messages, another check order) is not used.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import os
import re
import time

from . import v8json
from .js import UNDEFINED, JSError, JSObject, get, is_number, stringify, truthy


class JWTError(JSError):
    pass


def _key() -> bytes:
    return os.environ.get("JWT_KEY", "").encode()


def _b64url(b: bytes) -> str:
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


def sign(username, email) -> str:
    """jwt.sign({ username, email }, key): JSON.stringify drops undefined members, then `iat` is added."""
    payload = JSObject()
    if username is not UNDEFINED:
        payload["username"] = username
    if email is not UNDEFINED:
        payload["email"] = email
    payload["iat"] = float(int(time.time()))
    head = _b64url(b'{"alg":"HS256","typ":"JWT"}')
    body = _b64url(stringify(payload).encode("utf-8", "surrogatepass"))
    mac = hmac.new(_key(), f"{head}.{body}".encode(), hashlib.sha256).digest()
    return f"{head}.{body}.{_b64url(mac)}"


_JWS = re.compile(r"^[a-zA-Z0-9\-_]+?\.[a-zA-Z0-9\-_]+?\.([a-zA-Z0-9\-_]+)?$")


def _b64_loose(s: str) -> bytes:
    """Buffer.from(s, 'base64'): url-safe characters accepted, a dangling character ignored."""
    s = s.rstrip("=").replace("-", "+").replace("_", "/")
    while len(s) % 4 == 1:
        s = s[:-1]
    try:
        return base64.b64decode(s + "=" * (-len(s) % 4))
    except ValueError:
        return b""


def _binary(b: bytes) -> str:
    """Buffer.toString('binary') (latin1)."""
    return b.decode("latin-1")


def _try_parse(text: str):
    try:
        return v8json.parse(text), True
    except JSError:
        return None, False


_ALGS = {"HS256": hashlib.sha256, "HS384": hashlib.sha384, "HS512": hashlib.sha512}


def verify(token: str):
    """jwt.verify(token, key) with the default options. Returns the payload: an object, or its text when the payload
    is not a JSON object."""
    if token == "":
        raise JWTError("jwt must be provided")
    parts = token.split(".")
    if len(parts) != 3:
        raise JWTError("jwt malformed")
    if not _JWS.match(token):
        raise JWTError("invalid token")
    header, ok = _try_parse(_binary(_b64_loose(parts[0])))
    if not ok or not truthy(header):
        raise JWTError("invalid token")
    payload_text = _binary(_b64_loose(parts[1]))
    payload = payload_text
    if get(header, "typ") == "JWT":
        payload = v8json.parse(payload_text)  # jws.decode lets JSON.parse's SyntaxError through (testdata/lib-cases.json)
    if isinstance(payload, str):
        p, ok = _try_parse(payload)
        if ok and isinstance(p, JSObject):
            payload = p
    if parts[2].strip() == "":
        raise JWTError("jwt signature is required")
    alg = get(header, "alg")
    if not isinstance(alg, str) or alg not in _ALGS:
        raise JWTError("invalid algorithm")
    mac = hmac.new(_key(), f"{parts[0]}.{parts[1]}".encode(), _ALGS[alg]).digest()
    if not hmac.compare_digest(_b64url(mac).encode(), parts[2].encode()):
        raise JWTError("invalid signature")
    now = int(time.time())
    nbf = get(payload, "nbf")
    if nbf is not UNDEFINED:
        if not is_number(nbf):
            raise JWTError("invalid nbf value")
        if nbf > now:
            raise JWTError("jwt not active")
    exp = get(payload, "exp")
    if exp is not UNDEFINED:
        if not is_number(exp):
            raise JWTError("invalid exp value")
        if now >= exp:
            raise JWTError("jwt expired")
    return payload
