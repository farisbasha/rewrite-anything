"""V8's JSON.parse messages and body-parser's strict mode, against a table printed by Node 22 and the running original
(tests/make_v8_cases.mjs)."""

import json
import math
import pathlib

import pytest

from app import v8json
from app.js import JSError, stringify

CASES = json.loads((pathlib.Path(__file__).parent / "testdata" / "v8-json-cases.json").read_text(encoding="utf-8", errors="surrogatepass"))


@pytest.mark.parametrize("case", CASES, ids=[repr(c["s"])[:40] for c in CASES])
def test_json_parse(case):
    want = case["parse"]
    if "error" in want:
        with pytest.raises(JSError) as e:
            v8json.parse(case["s"])
        assert e.value.message == want["error"]
    else:
        got = v8json.parse(case["s"])
        assert json.loads(stringify(got)) == json.loads(json.dumps(want["ok"])) or (
            isinstance(got, float) and math.isnan(got)
        )


@pytest.mark.parametrize("case", CASES, ids=[repr(c["s"])[:40] for c in CASES])
def test_body_parser(case):
    text = case["s"].removeprefix("\ufeff")  # iconv-lite strips the BOM while decoding
    if case["bodyError"] is None:
        v8json.parse_body(text)  # parsed: the original then answered its 404 page
        return
    with pytest.raises(JSError) as e:
        v8json.parse_body(text)
    assert e.value.message == case["bodyError"]
