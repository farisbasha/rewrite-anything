---
when: phase=port|fix, mode=api, area=handlers|validation
level: must
check: G16
evidence: examples/api-django-to-nestjs/port/src/api/ninja.ts
---
# Request bodies and django-ninja validation on NestJS

| id | Django Ninja | NestJS | Why |
|---|---|---|---|
| requests.01 | the WSGI request body is exactly `Content-Length` bytes; Ninja parses it as JSON whatever the `Content-Type` | `NestFactory.create(..., { bodyParser: false })`, read the raw stream in the first middleware, parse it in one function the views call | Express's `json()` parser reads only `application/json`, so a form or `text/plain` body becomes empty. Planted defect `json-only-content-type`. |
| requests.02 | an empty body is `{"errors": {"data": ["Field required"]}}` (422); a body that is not JSON is 400 `{"detail": "Cannot parse request body"}` | the body reader returns "absent" for zero bytes and throws a 400 error for a parse failure | Two different answers for "nothing" and "garbage". |
| requests.03 | Python's JSON rules: `NaN`, `Infinity`, the last of duplicate keys, UTF-16 and UTF-32 detection | a small Python-compatible JSON reader and writer (`core/pyjson.ts`), not `JSON.parse` and `JSON.stringify` | `JSON.stringify` escapes and spaces differently from `json.dumps` (the webhook body is compared byte for byte). |
| requests.04 | a failed validation is 422 `{"errors": {<last loc element>: [messages]}}` with pydantic's texts, `Value error, ` stripped | validate by hand in the order of the schema's fields and validators, collect pydantic's messages, and answer in Ninja's exception handler | `ValidationPipe` with `class-validator` answers 400 `{"message":[...],"error":"Bad Request"}` with its own texts. Planted defect `validation-pipe-400`. |
| requests.05 | `max_length` counts characters (code points) | count with `Array.from(s).length` | `s.length` counts UTF-16 units and `Buffer.byteLength` bytes. Planted defect `byte-length-username` (missed by this corpus). |
| requests.06 | Ninja wraps a nested schema input in `DjangoGetter`: a non-dict `user` or `article` gives "Field required" for each field | read fields through a getter that mimics attribute access on the value | A plain `typeof x === 'object'` check gives one error instead of one per field. |
| requests.07 | email fields: pydantic `validate_email` with email-validator 2.1.1, deliverability off; the normalised address is stored | port the normalisation (domain lower case, special-use TLDs such as `.test` rejected) | The stored email is compared in the users table. |

Read at the tags: django-ninja v1.4.1 `ninja/signature/details.py`, `ninja/params/models.py`, `ninja/errors.py`;
pydantic 2 error messages; email-validator 2.1.1.
