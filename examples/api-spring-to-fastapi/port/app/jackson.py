"""Jackson, as Spring Boot 2.6 configures it for the original, in Python's `json` module.

Reading (`@RequestBody` with `spring.jackson.deserialization.UNWRAP_ROOT_VALUE=true`): one root object whose only key is
the class's `@JsonRootName`; unknown fields ignored; a scalar coerced to a String field keeps its JSON text (`1.50`,
`1E2`, `true`); text after the root value ignored (FAIL_ON_TRAILING_TOKENS is off); `NaN` and `Infinity` refused.
Python's `json.loads` differs on each of these: it turns numbers into floats, accepts `NaN`, refuses trailing text and
cannot see a repeated root key.

Writing: `application/json` without a charset, keys in the getter order, no HTML escaping.
"""

from __future__ import annotations

import json


class JsonNumber(str):
    """A JSON number as it was written; Jackson's getValueAsString() of a number token is this text."""


class JsonObject(dict):
    """A JSON object that remembers how many keys it had before duplicates collapsed (the root may have only one)."""

    pairs = 0


def _object(pairs):
    o = JsonObject(pairs)
    o.pairs = len(pairs)
    return o


def _refuse_constant(name):
    raise ValueError(f"Non-standard token '{name}'")


_decoder = json.JSONDecoder(
    object_pairs_hook=_object,
    parse_int=JsonNumber,
    parse_float=JsonNumber,
    parse_constant=_refuse_constant,
)

_WS = " \t\n\r"


class NotReadable(Exception):
    """HttpMessageNotReadableException: Spring answers 400 with no body."""


def read_root(raw: bytes, root: str) -> dict:
    """The inner object of `{"<root>": {...}}`, or NotReadable."""
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError:
        raise NotReadable("invalid UTF-8") from None
    text = text.removeprefix("\ufeff").lstrip(_WS)
    try:
        doc, _end = _decoder.raw_decode(text)
    except ValueError:
        raise NotReadable("not JSON") from None
    if not isinstance(doc, JsonObject) or doc.pairs != 1 or root not in doc:
        raise NotReadable("root name")
    inner = doc[root]
    if not isinstance(inner, JsonObject):
        raise NotReadable("root value")
    return inner


def coerce_string(v):
    """StringDeserializer: null stays null, a string as it is, a number or boolean its JSON text, else 400."""
    if v is None or isinstance(v, str):  # JsonNumber is a str: its text
        return v
    if isinstance(v, bool):
        return "true" if v else "false"
    raise NotReadable("not a scalar")


def coerce_string_list(v):
    """CollectionDeserializer for List<String>: null stays null, an array of scalars, anything else 400."""
    if v is None:
        return None
    if not isinstance(v, list):
        raise NotReadable("not an array")
    return [coerce_string(x) for x in v]


def write(body) -> bytes:
    """MappingJackson2HttpMessageConverter: compact, UTF-8, `<`, `>` and `&` as they are."""
    return json.dumps(body, ensure_ascii=False, separators=(",", ":")).encode("utf-8", "surrogatepass")
