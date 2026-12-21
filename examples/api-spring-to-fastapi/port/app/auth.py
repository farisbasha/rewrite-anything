"""DefaultJwtService, JwtTokenFilter and BCryptPasswordEncoder of the original."""

from __future__ import annotations

import time
from dataclasses import dataclass

import bcrypt
import jwt

from .java import looks_like_bcrypt

# The original's default secret (application.properties `jwt.secret`) and session time.
JWT_SECRET = b"nRvyYC4soFxBdZ-F-5Nnzz5USXstR1YylsTd-mA0aKtI9HUlriGrtkf-TiuDapkLiUCogO3JOK7kwZisrHp6wA"
SESSION_SECONDS = 86400


@dataclass
class User:
    """A row of `users` (the original's User entity)."""

    id: str
    username: str | None
    email: str | None
    password: str | None
    bio: str | None
    image: str | None


def to_token(user: User) -> str:
    """DefaultJwtService.toToken: HS512, subject = user id, expiry in 24 h."""
    return jwt.encode({"sub": user.id, "exp": int(time.time()) + SESSION_SECONDS}, JWT_SECRET, algorithm="HS512")


def subject_of(token: str) -> str | None:
    """DefaultJwtService.getSubFromToken: the subject of a valid token, else None (never an error)."""
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=["HS512"]).get("sub")
    except Exception:  # noqa: BLE001: jjwt's every failure is Optional.empty()
        return None


def token_of(header: str | None) -> str | None:
    """`header.split(" ")[1]` in Java: trailing empty strings are dropped, the scheme is never checked."""
    if header is None:
        return None
    parts = header.split(" ")
    while parts and parts[-1] == "":
        parts.pop()
    return parts[1] if len(parts) >= 2 else None


def authenticate(store, header: str | None) -> User | None:
    """JwtTokenFilter: a valid token of an existing user authenticates the request; a missing, bad or expired token,
    or a user that no longer exists, leaves it anonymous. The URL rules decide what an anonymous request may reach."""
    token = token_of(header)
    if token is None:
        return None
    sub = subject_of(token)
    if not isinstance(sub, str):
        return None
    return store.user_by("id", sub)


def _bcrypt_input(raw: str) -> bytes:
    """What Spring Security 5.6's BCrypt reads of a password: at most 72 bytes, the rest ignored. The `bcrypt`
    package raises ValueError on longer input instead, so the port cuts it first."""
    return raw.encode("utf-8", "replace")[:72]  # String.getBytes(UTF_8): a lone surrogate becomes "?"


def hash_password(raw: str) -> str:
    """BCryptPasswordEncoder.encode: cost 10, `$2a$`."""
    return bcrypt.hashpw(_bcrypt_input(raw), bcrypt.gensalt(rounds=10, prefix=b"2a")).decode()


def password_matches(raw: str, stored: str | None) -> bool:
    """BCryptPasswordEncoder.matches: a stored value that does not look like bcrypt never matches."""
    return looks_like_bcrypt(stored) and bcrypt.checkpw(_bcrypt_input(raw), stored.encode())
