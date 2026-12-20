"""V8's JSON.parse (Node 22) with its SyntaxError messages, and body-parser 2's strict mode.

The original answers a body it cannot parse with that message as a 500 body, so the port parses JSON itself: Python's
`json` module accepts NaN and Infinity, names other positions and words, and counts code points where V8 counts UTF-16
units. Numbers come back as float, like JavaScript's one number type; objects as JSObject.
"""

from __future__ import annotations

import struct

from .js import JSError, JSObject


class JSONSyntaxError(JSError):
    pass


def _units(text: str) -> list[int]:
    b = text.encode("utf-16-le", "surrogatepass")
    return list(struct.unpack(f"<{len(b) // 2}H", b))


def _text(units) -> str:
    return struct.pack(f"<{len(units)}H", *units).decode("utf-16-le", "surrogatepass")


_WS = (0x20, 0x09, 0x0A, 0x0D)


class _Parser:
    def __init__(self, text: str):
        self.src = _units(text)
        self.pos = 0

    def where(self) -> str:
        line, col = 1, 1
        for u in self.src[: self.pos]:
            if u == 0x0A:
                line, col = line + 1, 1
            else:
                col += 1
        return f" in JSON at position {self.pos} (line {line} column {col})"

    def fail(self, msg: str) -> JSONSyntaxError:
        return JSONSyntaxError(msg + self.where())

    def unexpected(self) -> JSONSyntaxError:
        if self.pos >= len(self.src):
            return JSONSyntaxError("Unexpected end of JSON input")
        c = self.src[self.pos]
        if c == 0x22:
            return self.fail("Unexpected string")
        if c == 0x2D or 0x30 <= c <= 0x39:
            return self.fail("Unexpected number")
        tok = _text([c])  # one UTF-16 unit: V8 names half of a surrogate pair (testdata/v8-json-cases.json)
        ctx, n = 10, len(self.src)
        if n < 2 * ctx + 1:
            return JSONSyntaxError(f"Unexpected token '{tok}', \"{_text(self.src)}\" is not valid JSON")
        start, end = max(0, self.pos - ctx), min(n, self.pos + ctx)
        pre = "..." if start > 0 else ""
        post = "..." if end < n else ""
        return JSONSyntaxError(f"Unexpected token '{tok}', {pre}\"{_text(self.src[start:end])}\"{post} is not valid JSON")

    def skip_ws(self) -> None:
        while self.pos < len(self.src) and self.src[self.pos] in _WS:
            self.pos += 1

    def peek(self) -> int:
        return self.src[self.pos] if self.pos < len(self.src) else -1

    def literal(self, word: str, v):
        for ch in word:
            if self.pos >= len(self.src) or self.src[self.pos] != ord(ch):
                raise self.unexpected()
            self.pos += 1
        return v

    def value(self):
        c = self.peek()
        if c == 0x7B:
            return self.obj()
        if c == 0x5B:
            return self.arr()
        if c == 0x22:
            return self.string()
        if c == 0x2D or 0x30 <= c <= 0x39:
            return self.number()
        if c == 0x74:
            return self.literal("true", True)
        if c == 0x66:
            return self.literal("false", False)
        if c == 0x6E:
            return self.literal("null", None)
        raise self.unexpected()

    def obj(self):
        self.pos += 1
        o = JSObject()
        self.skip_ws()
        if self.peek() == 0x7D:
            self.pos += 1
            return o
        while True:
            if self.peek() != 0x22:
                raise self.fail("Expected property name or '}'")
            k = self.string()
            self.skip_ws()
            if self.peek() != 0x3A:
                raise self.fail("Expected ':' after property name")
            self.pos += 1
            self.skip_ws()
            o[k] = self.value()
            self.skip_ws()
            c = self.peek()
            if c == 0x2C:
                self.pos += 1
                self.skip_ws()
                if self.peek() != 0x22:
                    raise self.fail("Expected double-quoted property name")
            elif c == 0x7D:
                self.pos += 1
                return o
            else:
                raise self.fail("Expected ',' or '}' after property value")

    def arr(self):
        self.pos += 1
        out = []
        self.skip_ws()
        if self.peek() == 0x5D:
            self.pos += 1
            return out
        while True:
            out.append(self.value())
            self.skip_ws()
            c = self.peek()
            if c == 0x2C:
                self.pos += 1
                self.skip_ws()
                if self.peek() == 0x5D:
                    raise self.unexpected()
            elif c == 0x5D:
                self.pos += 1
                return out
            else:
                raise self.fail("Expected ',' or ']' after array element")

    _ESC = {0x22: 0x22, 0x5C: 0x5C, 0x2F: 0x2F, 0x62: 0x08, 0x66: 0x0C, 0x6E: 0x0A, 0x72: 0x0D, 0x74: 0x09}

    def string(self) -> str:
        self.pos += 1
        out: list[int] = []
        src = self.src
        while True:
            if self.pos >= len(src):
                raise self.fail("Unterminated string")
            c = src[self.pos]
            if c == 0x22:
                self.pos += 1
                return _text(out)
            if c < 0x20:
                raise self.fail("Bad control character in string literal")
            if c == 0x5C:
                self.pos += 1
                if self.pos >= len(src):
                    raise self.fail("Unterminated string")
                e = src[self.pos]
                if e in self._ESC:
                    out.append(self._ESC[e])
                elif e == 0x75:
                    v = 0
                    for i in range(1, 5):
                        if self.pos + i >= len(src) or not _is_hex(src[self.pos + i]):
                            self.pos += i
                            raise self.fail("Bad Unicode escape")
                        v = v << 4 | int(chr(src[self.pos + i]), 16)
                    out.append(v)
                    self.pos += 4
                else:
                    raise self.fail("Bad escaped character")
                self.pos += 1
            else:
                out.append(c)
                self.pos += 1

    def _digits(self) -> None:
        while 0x30 <= self.peek() <= 0x39:
            self.pos += 1

    def number(self) -> float:
        start = self.pos
        if self.peek() == 0x2D:
            self.pos += 1
            if not 0x30 <= self.peek() <= 0x39:
                raise self.fail("No number after minus sign")
        if self.peek() == 0x30:
            self.pos += 1
            if 0x30 <= self.peek() <= 0x39:  # a leading zero: V8 points at the next digit
                raise self.fail("Unexpected number")
        else:
            self._digits()
        if self.peek() == 0x2E:
            self.pos += 1
            if not 0x30 <= self.peek() <= 0x39:
                raise self.fail("Unterminated fractional number")
            self._digits()
        if self.peek() in (0x65, 0x45):
            self.pos += 1
            if self.peek() in (0x2B, 0x2D):
                self.pos += 1
            if not 0x30 <= self.peek() <= 0x39:
                raise self.fail("Exponent part is missing a number")
            self._digits()
        return float(_text(self.src[start : self.pos]))


def _is_hex(u: int) -> bool:
    return 0x30 <= u <= 0x39 or 0x41 <= u <= 0x46 or 0x61 <= u <= 0x66


def parse(text: str):
    """JSON.parse(text)."""
    p = _Parser(text)
    p.skip_ws()
    v = p.value()
    p.skip_ws()
    if p.pos < len(p.src):
        raise JSONSyntaxError("Unexpected non-whitespace character after JSON" + p.where().replace(" in JSON", "", 1))
    return v


def strict_error(text: str) -> JSONSyntaxError:
    """body-parser 2's strict mode for a body whose first character is not `{` or `[`: it parses the text with that
    character and everything after it replaced by `#`, then puts the original characters back into V8's message."""
    units = _units(text)
    idx = 0
    while idx < len(units) and units[idx] in _WS:
        idx += 1
    partial = _text(units[:idx]) + "#" * (len(units) - idx)
    try:
        parse(partial)
        return JSONSyntaxError("strict violation")
    except JSONSyntaxError as e:
        msg = e.message
    out, i = [], 0
    while i < len(msg):
        if msg[i] != "#":
            out.append(msg[i])
            i += 1
            continue
        j = i
        while j < len(msg) and msg[j] == "#":
            j += 1
        out.append(_text(units[idx : min(idx + (j - i), len(units))]))
        i = j
    return JSONSyntaxError("".join(out))


def parse_body(text: str):
    """body-parser 2's json parse step on the decoded text: an empty body is `{}`, then strict mode, then JSON.parse."""
    if text == "":
        return JSObject()
    first = text.lstrip(" \t\n\r")
    if first and first[0] not in "{[":
        raise strict_error(text)
    return parse(text)
