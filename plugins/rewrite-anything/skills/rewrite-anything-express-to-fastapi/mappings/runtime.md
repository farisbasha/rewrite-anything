---
when: phase=port|fix, mode=api, area=requests|errors|validation
level: must
check: review
evidence: examples/api-express-to-fastapi/port/tests/testdata/js-cases.json
---
# The JavaScript behind the original's answers, in Python

The original's request values are JavaScript values and many answers are JavaScript error texts. Python's built-ins
differ in small ways that change those answers. Each row is checked by a unit test against a table Node printed
(`port/tests/make_*_cases.mjs`).

| id | Node 22 | Python port | Why | Seen in |
|---|---|---|---|---|
| js.01 | `undefined` and `null` are two values | a singleton `UNDEFINED` for a missing property, `None` for null | "as it is undefined." and "as it is null." are different 500 texts. | probes `body-empty-object`; `edge/10` |
| js.02 | body-parser's strict mode and V8's `JSON.parse` messages over UTF-16 positions | `app/v8json.py`; `json.loads` accepts `NaN` and names other positions | Two V8 rules a first parser misses: `[1` at the end is "Expected ',' or ']' after array element", a leading zero is "Unexpected number" at the next digit; a token outside the BMP is named by one UTF-16 unit. | `tests/test_v8json.py` (55 inputs, the original's own 500 bodies); port log entry 4 |
| js.03 | `String(n)`: no `.0`, decimal up to 1e21, `1.5e-7` | `number_string` from `repr`'s shortest digits | `str(1e16)` is `1e+16`, `str(1.0)` is `1.0`. | `test_number_string` |
| js.04 | `Number(s)` (the `*` operator): `0x1A`, `Infinity`, no `inf`, `nan` or `_` | `to_number` with a decimal-literal check before `float()` | `float("inf")`, `float("1_000")` work in Python. | `test_to_number`; `edge/30` to `edge/35` |
| js.05 | `parseInt`: whitespace, sign, `0x`, digits until the first other character | `parse_int` | `int("12abc")` raises. | `test_parse_int`; `quirks/09` |
| js.06 | `String.prototype.trim` | strip the JS whitespace set | `str.strip()` also removes `\x1c` to `\x1f` and `\x85`. | `test_trim` |
| js.07 | the original's `slugify`: `/\W|_/g` without `u` works on UTF-16 units | ASCII letters and digits kept, every other unit a `-` (two for a character outside the BMP) | Python's `\W` is Unicode-aware: `é` stays. | `test_slugify`; `quirks/22`; defect `python-slugify` |
| js.08 | `JSON.stringify`: integers without `.0`, NaN as null, lone surrogates escaped | `stringify` | `json.dumps` writes `NaN` and `1.0`. | `test_stringify` |
| js.09 | `Date.prototype.toISOString`: `2026-12-20T10:00:00.123Z` | `iso()` | `datetime.isoformat()` writes `+00:00` and six digits; the judge compares the shape. | defect `dates-isoformat` |
| js.10 | `true === 1` is false | `same_value` checks types first | `True == 1` in Python: an update of `bio: true` over `1` would count as no change. | `test_same_value_keeps_types_apart` |
| js.11 | the query: node's `querystring`, a repeated key an array, a bad escape kept, bad bytes U+FFFD | `query_parse` with `unquote(errors="replace")` | Starlette's `request.query_params` keeps the last value of a repeated key. | `test_query`; `quirks/10` |
| js.12 | node `bcrypt` 6: "data and salt arguments required", "data and hash must be strings", cost 10, input cut at 72 bytes | `app/passwords.py` raises the same texts and cuts first | The Python `bcrypt` 5 raises `ValueError` over 72 bytes. | `tests/test_libs.py`; defect `bcrypt-long-password-error` |

Calibrated: Node 22.24, body-parser 2.2.2, bcrypt 6.0.0 against Python 3.12 (hosted image) and 3.14 (unit tests), bcrypt 5.1.
