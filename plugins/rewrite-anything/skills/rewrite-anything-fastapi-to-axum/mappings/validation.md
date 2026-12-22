---
when: phase=port|fix, mode=api, area=validation|errors
level: must
check: review
evidence: examples/api-fastapi-to-axum/port/src/pyd.rs
---
# FastAPI request handling and pydantic 1 in Rust

serde refuses what pydantic 1 coerces and words its errors differently. Parse the body into a Python-like value
(`PyVal`) and validate it with pydantic 1.9's rules; do not deserialize into typed structs.

| id | FastAPI / pydantic 1 | Rust | Why |
|---|---|---|---|
| valid.01 | The body is read only for endpoints with a body parameter, before any dependency; JSON only without a content type or for `application/json` and `application/*+json` (`email.message` parsing of the header); any other body stays bytes and is "field required" | a parser that follows `email.message.Message.get_content_type()` | Probes `body-wrong-content-type`; a bad JSON body without a token is 422, not 403. |
| valid.02 | A body that is not JSON: 422, `loc` `["body", pos]`, `str(JSONDecodeError)`, type `value_error.jsondecode`, `ctx` with `msg`, `doc`, `pos`, `lineno`, `colno`; bad UTF-8 or nesting too deep: 400 `There was an error parsing the body` | a scanner that follows CPython 3.9's `_json.c` and `json/decoder.py` messages and positions (characters, not bytes) | `fapi/22-35`. Python accepts `NaN`, `Infinity` and duplicate keys (the last wins). |
| valid.03 | Dependencies are solved in declaration order, sub-dependencies first, then the dependant's path and query parameters, the body last; an `HTTPException` ends the request, validation errors are collected; a dependency that failed is not cached, so a second use reports its error again | a request object with a cache per dependency and an error list | `fapi/100`: an invalid `comment_id` is reported twice. |
| valid.04 | `str` fields take `int`, `float` and `bool` as `str(v)` (`"4242"`, `"1.5"`, `"True"`); lists, dicts and `null` are "str type expected" / "none is not an allowed value" | `str_validator` over `PyVal` | serde's `String` refuses numbers; Rust prints `true`. |
| valid.05 | `orm_mode` request models read attributes of a non-dict value (`getattr`), plain models `dict(value)`; a list of pairs is a dict | emulate both per model | `fapi/10`. |
| valid.06 | `EmailStr` (email-validator 1.1.3): the local part kept, the domain lower-cased (IDNA) | validate, then lower-case only after the `@` | `fapi/14-15`. |
| valid.07 | `int` query parameters: Python's `int(str)` (blanks, `_` between digits, Unicode digits), then `ge`; a value beyond 64 bits passes validation and asyncpg refuses it: 500 | an arbitrary-length integer (`PyInt`), 500 only when bound | `fapi/86`. |
| valid.08 | `HttpUrl` with a scheme other than http(s): its error's `ctx` holds a `set`, which the app's 422 handler cannot JSON-encode: 500 | mark such errors and answer the 500 page | `fapi/46`. |
| valid.09 | 422 bodies are `{"errors": [...]}` from the app's own handler, not FastAPI's `{"detail": [...]}`; each error `loc`, `msg`, `type` and `ctx` only when there is one | one error renderer | Every 422. |

Calibrated: FastAPI 0.79.1, pydantic 1.9.2 (compiled), Python 3.9.10, email-validator 1.1.3.
