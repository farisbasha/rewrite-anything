"""The node `bcrypt` module (6.x) as the original calls it: cost 10, its argument errors as 500 texts, and input cut at
72 bytes. The Python `bcrypt` package raises ValueError for a longer password (5.0 and later), so the port cuts first.
"""

from __future__ import annotations

import bcrypt

from .js import UNDEFINED, JSError


def _cut(password: str) -> bytes:
    return password.encode("utf-8", "surrogatepass")[:72]


def hash_password(password) -> str:
    if password is UNDEFINED or password is None:
        raise JSError("data and salt arguments required")
    if not isinstance(password, str):
        raise JSError("data must be a string or Buffer and salt must either be a salt string or a number of rounds")
    return bcrypt.hashpw(_cut(password), bcrypt.gensalt(10)).decode()


def check_password(password, hashed) -> bool:
    if password is UNDEFINED or password is None or hashed is UNDEFINED or hashed is None:
        raise JSError("data and hash arguments required")
    if not isinstance(password, str) or not isinstance(hashed, str):
        raise JSError("data and hash must be strings")
    try:
        return bcrypt.checkpw(_cut(password), hashed.encode())
    except ValueError:  # not a bcrypt hash: node's compare answers false
        return False
