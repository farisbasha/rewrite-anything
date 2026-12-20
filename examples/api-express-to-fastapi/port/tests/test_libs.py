"""jsonwebtoken and bcrypt behaviour against a table printed by the original's own modules (tests/make_lib_cases.mjs)."""

import json
import os
import pathlib

import pytest

from app import jsonwebtoken, passwords
from app.js import UNDEFINED, JSError, JSObject

DATA = json.loads((pathlib.Path(__file__).parent / "testdata" / "lib-cases.json").read_text())
os.environ["JWT_KEY"] = DATA["key"]
# the clock of the moment the table was printed, so `exp` and `nbf` cases keep their answer
NOW = next(c["ok"]["iat"] for c in DATA["jwt"] if isinstance(c.get("ok"), dict) and "iat" in c["ok"])


@pytest.mark.parametrize("case", DATA["jwt"], ids=[c["t"][:24] or "empty" for c in DATA["jwt"]])
def test_verify(case, monkeypatch):
    monkeypatch.setattr(jsonwebtoken.time, "time", lambda: NOW + 1)
    if "error" in case:
        with pytest.raises(JSError) as e:
            jsonwebtoken.verify(case["t"])
        assert e.value.message == case["error"]
    else:
        got = jsonwebtoken.verify(case["t"])
        want = case["ok"]
        assert (dict(got) if isinstance(got, JSObject) else got) == want


def test_sign_round_trip():
    t = jsonwebtoken.sign("u", "u@x.y")
    p = jsonwebtoken.verify(t)
    assert p["username"] == "u" and p["email"] == "u@x.y" and "iat" in p
    assert "username" not in jsonwebtoken.verify(jsonwebtoken.sign(UNDEFINED, "u@x.y"))


def _v(x):
    return UNDEFINED if x == "<undefined>" else (JSObject(x) if isinstance(x, dict) else x)


@pytest.mark.parametrize("case", DATA["bcrypt"])
def test_bcrypt_errors(case):
    p, h = _v(case["p"]), _v(case["h"])
    for fn, want in ((lambda: passwords.hash_password(p), case["hash"]), (lambda: passwords.check_password(p, h), case["compare"])):
        if want == "OK":
            fn()
        else:
            with pytest.raises(JSError) as e:
                fn()
            assert e.value.message == want


def test_bcrypt_cuts_at_72_bytes():
    c = DATA["longPasswordCut"]
    assert passwords.check_password(c["password"], c["hash72"]) is c["compare"]
    h = passwords.hash_password("y" * 100)
    assert h.startswith("$2b$10$") and passwords.check_password("y" * 72, h)
