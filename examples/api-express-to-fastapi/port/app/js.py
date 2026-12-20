"""JavaScript values and the few runtime rules the original's handlers depend on.

The original is JavaScript: request bodies are JS values (what JSON.parse returns), and many answers are the text of a
JS TypeError. Python's own rules differ in ways that change answers (`str.strip` removes other characters than
`String.prototype.trim`, `len` counts code points, not UTF-16 units, `True == 1`, `repr(1e16)` is not `String(1e16)`),
so they are written out here.
"""

from __future__ import annotations

import math
import re
from decimal import Decimal


class _Undefined:
    """JavaScript's `undefined`: a missing property. JSON null is Python None."""

    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def __bool__(self) -> bool:
        return False

    def __repr__(self) -> str:
        return "undefined"


UNDEFINED = _Undefined()


class JSObject(dict):
    """A parsed JSON object. dict keeps insertion order; a repeated key keeps its first place and its last value."""


class JSError(Exception):
    """A JavaScript runtime error (TypeError, SyntaxError, a library's Error): the error handler answers 500 with it."""

    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


class AppError(Exception):
    """The original's own error classes (helper/customErrors.js) with the status its error handler gives them."""

    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status
        self.message = message


def not_found(prop: str, message: str = "") -> AppError:
    return AppError(404, f"{prop} not found {message}")


def unauthorized() -> AppError:
    return AppError(401, "You need to login first!")


def forbidden(what: str) -> AppError:
    return AppError(403, f"You are not the author of this {what}")


def field_required(field: str) -> AppError:
    return AppError(422, f"{field} is required")


def already_taken(prop: str, message: str = "") -> AppError:
    return AppError(422, f"{prop} already exists.. {message}")


def is_number(v) -> bool:
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def get(v, key: str):
    """Property access on any JS value: a missing property is undefined; strings, numbers and booleans have none of
    the properties the handlers read."""
    if isinstance(v, JSObject):
        return v.get(key, UNDEFINED)
    return UNDEFINED


def read(v, key: str):
    """`expr.key` on a value that may be undefined or null (V8's message)."""
    if v is UNDEFINED:
        raise JSError(f"Cannot read properties of undefined (reading '{key}')")
    if v is None:
        raise JSError(f"Cannot read properties of null (reading '{key}')")
    return get(v, key)


def destructure(v, first: str, expr: str) -> None:
    """`const { first, ... } = expr`: V8 names the first property of the pattern and the source expression."""
    if v is UNDEFINED:
        raise JSError(f"Cannot destructure property '{first}' of '{expr}' as it is undefined.")
    if v is None:
        raise JSError(f"Cannot destructure property '{first}' of '{expr}' as it is null.")


def truthy(v) -> bool:
    """ToBoolean."""
    if v is UNDEFINED or v is None:
        return False
    if isinstance(v, bool):
        return v
    if is_number(v):
        return v != 0 and not math.isnan(v)
    if isinstance(v, str):
        return v != ""
    return True


def number_string(x) -> str:
    """Number.prototype.toString(): decimal notation from 1e-7 to 1e21, no `.0`, `1e+21`, `1.5e-7`."""
    if isinstance(x, int) and not isinstance(x, bool):
        x = float(x)
    if math.isnan(x):
        return "NaN"
    if math.isinf(x):
        return "Infinity" if x > 0 else "-Infinity"
    if x == 0:
        return "0"
    sign = "-" if x < 0 else ""
    t = Decimal(repr(abs(x))).as_tuple()  # repr is the shortest text that reads back, as in V8
    digits = "".join(map(str, t.digits)).rstrip("0") or "0"
    k = len(digits)
    n = t.exponent + len(t.digits)  # value = 0.d1d2...dk x 10^n
    if k <= n <= 21:
        return sign + digits + "0" * (n - k)
    if 0 < n <= 21:
        return sign + digits[:n] + "." + digits[n:]
    if -6 < n <= 0:
        return sign + "0." + "0" * (-n) + digits
    e = n - 1
    exp = ("+" if e >= 0 else "-") + str(abs(e))
    if k == 1:
        return sign + digits + "e" + exp
    return sign + digits[0] + "." + digits[1:] + "e" + exp


def js_string(v) -> str:
    """String(v)."""
    if v is UNDEFINED:
        return "undefined"
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if is_number(v):
        return number_string(v)
    if isinstance(v, str):
        return v
    if isinstance(v, list):
        return ",".join("" if e is None or e is UNDEFINED else js_string(e) for e in v)
    return "[object Object]"


# String.prototype.trim removes WhiteSpace and LineTerminator. Python's str.strip also removes \x1c-\x1f and \x85.
_JS_SPACE = "\t\n\x0b\x0c\r \xa0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff"


def js_trim(s: str) -> str:
    return s.strip(_JS_SPACE)


_DECIMAL = re.compile(r"[+-]?(?:\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)\Z")
_RADIX = {"x": 16, "X": 16, "o": 8, "O": 8, "b": 2, "B": 2}


def to_number(v) -> float:
    """ToNumber, as the `*` operator applies it to a query value (a string, an array of strings, or a number)."""
    if v is UNDEFINED:
        return math.nan
    if v is None:
        return 0.0
    if isinstance(v, bool):
        return 1.0 if v else 0.0
    if is_number(v):
        return float(v)
    if isinstance(v, list):
        if not v:
            return 0.0
        if len(v) == 1:
            return to_number(js_string(v[0]))
        return math.nan
    if isinstance(v, str):
        t = js_trim(v)
        if t == "":
            return 0.0
        if len(t) > 2 and t[0] == "0" and t[1] in _RADIX:
            try:
                return float(int(t[2:], _RADIX[t[1]])) if re.fullmatch(r"[0-9a-zA-Z]+", t[2:]) else math.nan
            except ValueError:
                return math.nan
        if t in ("Infinity", "+Infinity"):
            return math.inf
        if t == "-Infinity":
            return -math.inf
        if not _DECIMAL.match(t):  # float() would also take "inf", "nan" and "1_0"
            return math.nan
        return float(t)
    return math.nan


def _digit(c: str) -> int:
    if "0" <= c <= "9":
        return ord(c) - 48
    if "a" <= c <= "z":
        return ord(c) - 87
    if "A" <= c <= "Z":
        return ord(c) - 55
    return 99


def parse_int(v) -> float:
    """parseInt(String(v)) with no radix: leading whitespace, a sign, `0x` means hex, then digits."""
    s = js_trim(js_string(v))
    sign = 1.0
    if s.startswith("-"):
        sign, s = -1.0, s[1:]
    elif s.startswith("+"):
        s = s[1:]
    base = 10
    if len(s) >= 2 and s[0] == "0" and s[1] in "xX":
        base, s = 16, s[2:]
    end = 0
    while end < len(s) and _digit(s[end]) < base:
        end += 1
    if end == 0:
        return math.nan
    return sign * (float(s[:end]) if base == 10 else float(int(s[:end], 16)))


def utf16_len(s: str) -> int:
    """A JS string's `length` (UTF-16 units)."""
    return sum(2 if ord(c) > 0xFFFF else 1 for c in s)


def js_lower(s: str) -> str:
    """String.prototype.toLowerCase: Unicode full case mapping, as str.lower does (İ becomes i + U+0307)."""
    return s.lower()


def slugify(v) -> str:
    """The original's helper: trim, toLowerCase, then every UTF-16 unit that is not [A-Za-z0-9] becomes "-".
    JavaScript's `\\W` without the `u` flag is ASCII only and works on UTF-16 units: one emoji is two dashes."""
    if not isinstance(v, str):
        raise JSError("string.trim is not a function")
    out = []
    for c in js_lower(js_trim(v)):
        if c.isascii() and c.isalnum():
            out.append(c)
        else:
            out.append("--" if ord(c) > 0xFFFF else "-")
    return "".join(out)


def iterate(v, name: str) -> list:
    """`for (const x of v)`: arrays give their elements, strings their code points; anything else is not iterable."""
    if isinstance(v, list):
        return v
    if isinstance(v, str):
        return list(v)
    raise JSError(f"{name} is not iterable")


def trim_of(v, name: str) -> str:
    """`tag.trim()` on any element."""
    if isinstance(v, str):
        return js_trim(v)
    if v is UNDEFINED:
        raise JSError("Cannot read properties of undefined (reading 'trim')")
    if v is None:
        raise JSError("Cannot read properties of null (reading 'trim')")
    raise JSError(f"{name}.trim is not a function")


def same_value(a, b) -> bool:
    """The equality Sequelize's `changed()` uses for a scalar attribute: arrays and objects always count as changed,
    and a boolean never equals a number (Python's True == 1 does)."""
    if isinstance(a, (list, dict)) or isinstance(b, (list, dict)):
        return False
    if isinstance(a, bool) or isinstance(b, bool):
        return isinstance(a, bool) and isinstance(b, bool) and a == b
    if is_number(a) and is_number(b):
        return a == b
    return type(a) is type(b) and a == b


def ordered_keys(o: dict) -> list:
    """JS property order: integer-like keys ascending first, then the others in insertion order."""
    ints = [k for k in o if k.isdigit() and k.isascii() and str(int(k)) == k and int(k) < 2**32 - 1]
    rest = [k for k in o if k not in ints]
    return sorted(ints, key=int) + rest


def inspect(v) -> str:
    """A short util.inspect, for Sequelize's "Invalid value" message."""
    if isinstance(v, dict):
        if not v:
            return "{}"
        return "{ " + ", ".join(f"{k}: {inspect(v[k])}" for k in ordered_keys(v)) + " }"
    if isinstance(v, str):
        return "'" + v + "'"
    if isinstance(v, list):
        return "[ " + ", ".join(inspect(e) for e in v) + " ]" if v else "[]"
    return js_string(v)


def _quote(s: str) -> str:
    out = ['"']
    for c in s:
        o = ord(c)
        if c == '"':
            out.append('\\"')
        elif c == "\\":
            out.append("\\\\")
        elif c == "\b":
            out.append("\\b")
        elif c == "\f":
            out.append("\\f")
        elif c == "\n":
            out.append("\\n")
        elif c == "\r":
            out.append("\\r")
        elif c == "\t":
            out.append("\\t")
        elif o < 0x20 or 0xD800 <= o <= 0xDFFF:  # well-formed JSON.stringify: lone surrogates as escapes
            out.append(f"\\u{o:04x}")
        else:
            out.append(c)
    out.append('"')
    return "".join(out)


def stringify(v) -> str:
    """JSON.stringify(v): undefined members are left out, NaN and Infinity are null, numbers as JS prints them, only
    `"`, `\\`, control characters and lone surrogates escaped (json.dumps escapes non-ASCII and writes NaN)."""
    if v is None or v is UNDEFINED:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if is_number(v):
        if isinstance(v, float) and (math.isnan(v) or math.isinf(v)):
            return "null"
        return number_string(v)
    if isinstance(v, str):
        return _quote(v)
    if hasattr(v, "isoformat"):
        return '"' + iso(v) + '"'
    if isinstance(v, (list, tuple)):
        return "[" + ",".join("null" if e is UNDEFINED else stringify(e) for e in v) + "]"
    if isinstance(v, dict):
        keys = ordered_keys(v) if isinstance(v, JSObject) else list(v)
        return "{" + ",".join(_quote(k) + ":" + stringify(v[k]) for k in keys if v[k] is not UNDEFINED) + "}"
    return "null"


def iso(d) -> str:
    """Date.prototype.toISOString: UTC, milliseconds, `Z` (datetime.isoformat writes `+00:00` and microseconds)."""
    from datetime import timezone

    d = d.astimezone(timezone.utc)
    return d.strftime("%Y-%m-%dT%H:%M:%S.") + f"{d.microsecond // 1000:03d}Z"
