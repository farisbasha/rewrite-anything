"""The Java behaviour the port copies. Expected values are the tables of the Go port's java_test.go (checked there
against the NestJS port's helpers, which the hosted proof matched against the Spring original)."""

from app.java import hash_set_order, is_email, iso, java_trim, parse_spring_int, to_slug


def test_hash_set_order():
    assert hash_set_order(["dragons", "training", "coffee", "reactjs", "angularjs"]) == ["coffee", "training", "angularjs", "reactjs", "dragons"]
    assert hash_set_order(["a", "b", "a", None]) == [None, "a", "b"]
    assert hash_set_order(["ünïcödé", "😀", "x"]) == ["ünïcödé", "😀", "x"]


def test_to_slug():
    assert to_slug("How to train your dragon") == "how-to-train-your-dragon"
    assert to_slug("Hello, World. Again?") == "hello-world-again-"
    assert to_slug("a’b”c") == "a-b-c"
    assert to_slug("ＡＢ﹐C") == "-c"
    assert to_slug("a\u00a0b") == "a\u00a0b"  # Java's \s is ASCII only


def test_parse_spring_int():
    ok = {"20": 20, " 1 0": 10, "0x10": 16, "#ff": 255, "-0x80000000": -2147483648, "+5": 5, "010": 10}
    for text, want in ok.items():
        assert parse_spring_int(text) == want, text
    for text in ["2147483648", "abc", "1e3", "+0x10", "0x", "1_0", ""]:
        assert parse_spring_int(text) is None, text


def test_is_email():
    cases = {"a@b": True, "a@b.c": True, "x": False, "a@[1.2.3.4]": True, "a@[1.2.3.400]": False, '"q"@x.y': True, "ü@ü.de": True, "a..b@c": False}
    for text, want in cases.items():
        assert is_email(text) is want, text


def test_trim_keeps_no_break_space():
    assert java_trim("\u00a0") == "\u00a0"
    assert java_trim(" \t\x01a\x1f ") == "a"


def test_iso_keeps_trailing_zeros():
    assert iso(1797411600170) == "2026-12-16T09:00:00.170Z"
    assert iso(1797411600000) == "2026-12-16T09:00:00.000Z"
