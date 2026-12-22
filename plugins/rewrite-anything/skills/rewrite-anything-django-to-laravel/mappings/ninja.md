---
when: phase=port|fix, mode=api, area=handlers|validation|serialization
level: must
check: G16
evidence: examples/api-django-to-laravel/port/app/Ninja/Input.php
---
# django-ninja bodies and pydantic rules in Laravel

pydantic does not run in the port, and Laravel's `Validator` has other messages, other orders and other coercions, so
each schema's decisions are written out from the original's schemas (`apps/*/schemas.py`) and pydantic-core's texts.

| id | Django | Laravel | Why |
|---|---|---|---|
| ninja.01 | `request.body` parsed as JSON whatever the content type; empty is a 422 on `data`; not JSON is 400 `{"detail": "Cannot parse request body"}` | `$request->getContent()` and `json_decode($raw, false, 512, JSON_THROW_ON_ERROR)` (objects stay objects), never `$request->input()`, `->json()`, `->all()` or a `FormRequest` | `input()` reads JSON only when `Content-Type` says JSON (`InteractsWithInput`, `isJson()`), so a body sent without it is empty (planted defect `input-json-content-type`); `TrimStrings` and `ConvertEmptyStringsToNull` change `" x "` and `""` (planted defect `laravel-middleware-defaults`). |
| ninja.02 | ninja's `DjangoGetter`: a non-object input is read by attribute | read fields from `stdClass` with `property_exists`; a JSON string answers only `title` (Python's `str.title()`) | `null`, `[]` or `"x"` as the root give `Field required` on the root key; `json_decode(..., true)` makes `{}` and `[]` the same. |
| ninja.03 | errors grouped as `{<last element of loc>: [messages]}` in field order; a list item under its index; a union member under its tag (`str`, `_Empty`) | an ordered `Errors` map encoded as an object (`(object)`), aborting with 422 | `json_encode` of an empty PHP array is `[]`, of a list-like one a JSON list. |
| ninja.04 | `EmailStr` (email-validator 2.1, no deliverability check) behind a `can't be blank` validator | `Text::validEmail`: one `@`, a dot-atom local part up to 64 characters, a domain with a period, special-use names refused, the local part NFC (`Normalizer`) and the domain lower-cased | Laravel's `email` rule accepts and refuses other addresses and does not normalise; the normalised address is stored and answered. |
| ninja.05 | validator order per schema: register blank before the type check; login type, then blank, then format; update: null is `""`, then blank, then format, then length | write each schema's order out in its view | The same bad value gets a different message under each schema. |
| ninja.06 | `str` fields refuse numbers (pydantic v2 does not coerce); `max_length` counts characters | anything but a PHP `string` is `Input should be a valid string`; lengths with `mb_strlen($s, 'UTF-8')` | `strlen` counts bytes (planted defect `byte-length-username`, predicted missed: no long non-ASCII value is sent). |
| ninja.07 | query and path ints (`limit`, `offset`, `comment_id`) through pydantic's lax int: whitespace, a sign, digits; the last of repeated values | `pyInt` and a reader of the raw `QUERY_STRING` that keeps the last value | PHP's `$_GET` keeps the last value too but turns `a.b` into `a_b` and `x[]` into arrays; `(int)` reads `"5abc"` as 5. |

Not covered (never sent by the corpus): JSON `NaN` and `Infinity` (Python accepts them, `json_decode` does not),
numbers beyond 64 bits (PHP turns them into floats), a body in UTF-16 or with a byte order mark.

Calibrated: pydantic 2, email-validator 2.1.1, django-ninja 1.4.1, PHP 8.4 `ext/json`, Laravel 13.48.
