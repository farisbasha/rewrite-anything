"""The Java and Spring behaviour the original's answers depend on, in Python.

Python's built-ins differ from Java's in small ways that change answers: `str.strip()` also drops a no-break space,
`int()` takes `_` and refuses `0x1`, `re`'s `\\s` is Unicode-aware, `set()` order is salted per process, and
`datetime.isoformat()` writes `+00:00` and six digits. Each helper below names the Java code it copies.
"""

from __future__ import annotations

import re
from datetime import UTC, datetime

INT_MIN, INT_MAX = -(2**31), 2**31 - 1


def is_empty(v: str | None) -> bool:
    """io.spring.Util.isEmpty."""
    return v is None or v == ""


def java_trim(s: str) -> str:
    """String.trim(): drops every char up to U+0020 at both ends, and no other space (not U+00A0)."""
    i, j = 0, len(s)
    while i < j and s[i] <= " ":
        i += 1
    while j > i and s[j - 1] <= " ":
        j -= 1
    return s[i:j]


def blank(v: str | None) -> bool:
    """Hibernate Validator's @NotBlank: null, or empty after String.trim()."""
    return v is None or java_trim(v) == ""


def _java_string_hash(s: str) -> int:
    """String.hashCode(): over UTF-16 code units, int32 overflow."""
    h = 0
    units = s.encode("utf-16-le", "surrogatepass")
    for i in range(0, len(units), 2):
        h = (31 * h + int.from_bytes(units[i : i + 2], "little")) & 0xFFFFFFFF
    return h


def hash_set_order(items: list[str | None]) -> list[str | None]:
    """The iteration order of `new HashSet<>(list)` for strings (OpenJDK 11): HashMap buckets of
    `(h ^ (h >>> 16)) & (n - 1)`, n = tableSizeFor(max((int) (size / .75f) + 1, 16)), insertion order inside a bucket,
    null in bucket 0. The original stores and answers an article's tags in this order."""
    unique: list[str | None] = []
    seen: set = set()
    for x in items:
        key = ("v", x) if x is not None else ("null",)
        if key not in seen:
            seen.add(key)
            unique.append(x)
    wanted = max(int(len(items) / 0.75) + 1, 16)
    n = 1
    while n < wanted:
        n <<= 1
    buckets: list[list[str | None]] = [[] for _ in range(n)]
    for x in unique:
        h = _java_string_hash(x) if x is not None else 0
        buckets[(h ^ (h >> 16)) & (n - 1)].append(x)
    return [x for b in buckets for x in b]


# Article.toSlug: `[\&|[\uFE30-\uFFA0]|\’|\”|\s\?\,\.]+` in java.util.regex, where `\s` is [ \t\n\x0B\f\r] only.
_SLUG = re.compile("[&|\ufe30-\uffa0\u2019\u201d \t\n\x0b\f\r?,.]+")


def to_slug(title: str) -> str:
    """Article.toSlug: lower case, then runs of the separators become one dash."""
    return _SLUG.sub("-", title.lower())


def _java_whitespace(c: str) -> bool:
    """Character.isWhitespace: Unicode space, line and paragraph separators except the no-break ones, and
    U+0009 to U+000D, U+001C to U+001F."""
    if c in "\t\n\x0b\f\r\x1c\x1d\x1e\x1f":
        return True
    if c in "\u00a0\u2007\u202f":
        return False
    return c in " \u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2008\u2009\u200a\u2028\u2029\u205f\u3000"


_HEX_DIGITS = re.compile(r"[0-9A-Fa-f]+")
_DEC = re.compile(r"[+-]?\d+")


def parse_spring_int(text: str) -> int | None:
    """Spring's String to int conversion for `@RequestParam int` (NumberUtils.parseNumber): every whitespace character
    removed (StringUtils.trimAllWhitespace), `0x`, `0X` and `#` after an optional `-` read as hex (Integer.decode),
    anything else Integer.valueOf. None where Spring answers 400."""
    t = "".join(c for c in text if not _java_whitespace(c))
    i = 1 if t.startswith("-") else 0
    if t.startswith(("0x", "0X"), i) or t.startswith("#", i):
        digits = t[i + (1 if t[i] == "#" else 2) :]
        if not _HEX_DIGITS.fullmatch(digits):
            return None
        v = int(digits, 16) * (-1 if i else 1)
    elif _DEC.fullmatch(t):
        v = int(t)
    else:
        return None
    return v if INT_MIN <= v <= INT_MAX else None


_LOCAL_ATOM = "[a-z0-9!#$%&'*+/=?^_`{|}~\u0080-\U0010ffff-]+"
_LABEL = "[a-z0-9\u0080-\U0010ffff](?:[a-z0-9\u0080-\U0010ffff-]{0,61}[a-z0-9\u0080-\U0010ffff])?"
_EMAIL_LOCAL = re.compile(f"{_LOCAL_ATOM}(\\.{_LOCAL_ATOM})*", re.IGNORECASE)
_EMAIL_QUOTED = re.compile(r'"([^"\\]|\\.)*"')
_EMAIL_DOMAIN = re.compile(f"{_LABEL}(\\.{_LABEL})*", re.IGNORECASE)
_EMAIL_IPV4 = re.compile(r"\[(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\]")


def _utf16_len(s: str) -> int:
    return len(s.encode("utf-16-le", "surrogatepass")) // 2


def is_email(v: str | None) -> bool:
    """Hibernate Validator's @Email: null and empty are valid, `a@b` is valid, lengths in UTF-16 units."""
    if v is None or v == "":
        return True
    at = v.rfind("@")
    if at == -1:
        return False
    local, domain = v[:at], v[at + 1 :]
    if _utf16_len(local) > 64 or _utf16_len(domain) > 255:
        return False
    if not _EMAIL_LOCAL.fullmatch(local) and not _EMAIL_QUOTED.fullmatch(local):
        return False
    ip = _EMAIL_IPV4.fullmatch(domain)
    if ip:
        return all(int(x) <= 255 for x in ip.groups())
    return bool(_EMAIL_DOMAIN.fullmatch(domain))


_BCRYPT = re.compile(r"\$2(a|y|b)?\$(\d\d)\$[./0-9A-Za-z]{53}")


def looks_like_bcrypt(s: str | None) -> bool:
    """BCryptPasswordEncoder.BCRYPT_PATTERN: matches() refuses anything else before it compares."""
    return s is not None and bool(_BCRYPT.fullmatch(s))


def iso(ms: int) -> str:
    """Jackson's DateTime serialiser (ISODateTimeFormat.dateTime().withZoneUTC()): three fraction digits and `Z`."""
    d = datetime.fromtimestamp(ms // 1000, UTC)
    return d.strftime("%Y-%m-%dT%H:%M:%S.") + f"{ms % 1000:03d}Z"


def boot_timestamp() -> str:
    """Spring Boot's error page timestamp: a java.util.Date through Jackson's StdDateFormat (`+00:00`, not `Z`)."""
    now = datetime.now(UTC)
    return now.strftime("%Y-%m-%dT%H:%M:%S.") + f"{now.microsecond // 1000:03d}+00:00"


def now_ms() -> int:
    """`new DateTime()`: the clock in milliseconds."""
    return int(datetime.now(UTC).timestamp() * 1000)
