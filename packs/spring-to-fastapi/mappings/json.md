---
when: phase=port|fix, mode=api, area=handlers|serialization|validation
level: must
check: G16
evidence: examples/api-spring-to-fastapi/port/app/jackson.py
---
# Jackson and MVC's message converters in Python

Spring reads bodies with Jackson (`spring.jackson.deserialization.UNWRAP_ROOT_VALUE=true`), which Python's `json`
module reads differently, and FastAPI's Pydantic models refuse what Jackson coerces. Read the bytes in the route and
parse them to Jackson's rules.

| id | Spring | FastAPI port | Why |
|---|---|---|---|
| json.01 | `@RequestBody` reads after the URL rules; no Pydantic | a `Depends` that returns `await request.body()`, then the reader in the handler | A Pydantic `str` field refuses `"password": 12345` with FastAPI's 422 `{"detail": [...]}`, where the original registers the user (201, `flow/52`; defect `pydantic-register-body`: 3 user rows missing). |
| json.02 | Jackson keeps a number's text for a String field (`1.50`, `1E2`), and `true`/`false` for a boolean | `json.JSONDecoder(parse_int=JsonNumber, parse_float=JsonNumber)` with `JsonNumber(str)`; booleans written as `"true"`/`"false"` | `json.loads` turns `1E2` into `100.0` (`edge/17`, `edge/18`). |
| json.03 | text after the root value is ignored; `NaN` and `Infinity` are refused; the root object has exactly one key, the `@JsonRootName` | `raw_decode` after skipping leading whitespace; `parse_constant` that raises; `object_pairs_hook` that keeps the key count | `json.loads` refuses trailing text (`edge/22`) and accepts `NaN`; a dict cannot tell `{"user":..,"user":..}` from one key; `edge/24` adds a second root key. |
| json.04 | media type first: no `Content-Type` is 400 with an empty body, else 415 with `Accept: application/json, application/*+json`; JSON and `+json` types accepted with any charset; a form POST with control characters in a name or value is a 500 (StrictHttpFirewall); a body Jackson refuses is 400 with no body | `read_bean` in that order | Probes `body-*` and `media-type-unsupported`; `accept` is compared (defect `415-without-accept`). |
| json.05 | absent fields keep the param class's default: null for `RegisterParam`, `""` for `UpdateUserParam` and `UpdateArticleParam` (`@Builder.Default`); `User.update` and `Article.update` skip null and `""` | a dict with only the keys sent, read with `.get(name, "")` where the class defaults to `""` | A port that writes null clears `bio` or `image`, which the original keeps. |
| json.06 | Jackson writes every getter, `ArticleData.getId()` and `getCursor()` (`{"data": updatedAt}`) included, in getter order; Joda times as `yyyy-MM-ddTHH:mm:ss.SSSZ` | dicts in getter order; `iso(ms)` with three fraction digits and `Z` | `datetime.isoformat()` writes six digits and `+00:00` (defect `isoformat-dates`). |
| json.07 | Bean Validation messages per field, `{"errors":{"field":[...]}}` with 422, in the validators' order | one dict per request, insertion-ordered | The judge compares the lists in order. |

Calibrated: Python 3.12 `json` against Jackson 2.13 (Spring Boot 2.6.3).
