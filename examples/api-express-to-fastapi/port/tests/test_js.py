"""JavaScript rules of app/js.py and the Express helpers of app/express.py, against a table printed by Node 22 and the
original's own modules (tests/make_js_cases.mjs)."""

import json
import math
import pathlib

import pytest

from app import express
from app.js import UNDEFINED, JSObject, js_trim, number_string, parse_int, same_value, slugify, stringify, to_number

D = json.loads((pathlib.Path(__file__).parent / "testdata" / "js-cases.json").read_text())


def js_num(x: float) -> str:
    return number_string(x)


@pytest.mark.parametrize("n,want", D["numberString"])
def test_number_string(n, want):
    assert number_string(float(n)) == want


@pytest.mark.parametrize("s,want", D["toNumber"])
def test_to_number(s, want):
    assert js_num(to_number(s)) == want


@pytest.mark.parametrize("s,want", D["parseInt"])
def test_parse_int(s, want):
    assert js_num(parse_int(s)) == want


@pytest.mark.parametrize("s,want", D["trim"])
def test_trim(s, want):
    assert js_trim(s) == want


@pytest.mark.parametrize("s,want", D["slugify"])
def test_slugify(s, want):
    assert slugify(s) == want


@pytest.mark.parametrize("q,want", D["query"])
def test_query(q, want):
    assert express.query_parse(q) == want


@pytest.mark.parametrize("s,want", D["encodeUrl"])
def test_encode_url(s, want):
    assert express.encode_url(s) == want


@pytest.mark.parametrize("s,want", D["contentType"])
def test_content_type(s, want):
    got = express.content_type(s)
    assert (None if got is None else {"type": got[0], "parameters": got[1]}) == want


def test_stringify():
    assert stringify(JSObject({"b": 1.0, "2": "x", "1": math.nan, "u": UNDEFINED, "s": "é<\u2028\ud800"})) == (
        '{"1":null,"2":"x","b":1,"s":"é<\u2028\\ud800"}'
    )


def test_same_value_keeps_types_apart():
    assert not same_value(True, 1.0) and not same_value("1", 1.0) and same_value(1, 1.0) and not same_value([], [])


def test_match_and_decode():
    assert express.match("/api/articles/:slug", "/API/Articles/x%2Fy/") == {"slug": "x%2Fy"}
    assert express.decode_param("x%2Fy") == "x/y"
    assert express.match("/api/tags", "/api/tags//") is None
    for bad in ("%E0%A4%A", "%ZZ", "%FF"):
        with pytest.raises(express.DecodeError, match=f"Failed to decode param '{bad}'"):
            express.decode_param(bad)


def test_res_json_has_charset():
    from app.deps import res_json

    assert res_json(200, {}).headers["content-type"] == "application/json; charset=utf-8"
