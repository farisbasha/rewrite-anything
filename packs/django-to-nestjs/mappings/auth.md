---
when: phase=port|fix, mode=api, area=auth
level: must
check: G16
evidence: examples/api-django-to-nestjs/port/src/core/auth.ts
---
# Tokens, sessions and passwords on NestJS

| id | Django | NestJS | Why |
|---|---|---|---|
| auth.01 | `TokenAuth` (`helpers/jwt_utils.py`) reads `Token <t>` or `Bearer <t>`; a missing header on a required route is 401 `{"errors": {"token": ["is missing"]}}` | authenticate inside the operation runner (the view's ninja `auth=`), not in a Nest guard | A guard answers before the view with Nest's own 401 or 403 body. |
| auth.02 | a bad token on a required route raises jwt-ninja's `APIError`, which no handler catches: Django's HTML 500 page | let the error reach the exception filter, which renders the 500 page | A JWT guard answers 401. Planted defect `guard-401-on-bad-token`. |
| auth.03 | on a `pass_even` route any token failure reads the request as anonymous | catch the token error there and continue with no user | Planted defect `guard-401-on-optional`. |
| auth.04 | every token (register, login, `GET` and `PUT /api/user`) gets a new `jwt_ninja_session` row | insert the row with jwt-ninja's columns in the same request, before the answer | The named check `sessions` and every later request with the token. Planted defect `session-not-stored`. |
| auth.05 | passwords are `pbkdf2_sha256$1000000$<22-char salt>$<base64>` (Django 5.2) | Node `crypto.pbkdf2` with 1,000,000 iterations, sha256, 32 bytes | The users table compares the hasher and the iteration count. Planted defect `pbkdf2-600000`. |
| auth.06 | tokens are HS256 with the Django `SECRET_KEY` and jwt-ninja's payload | `jsonwebtoken` with the same secret and payload keys | The judge normalises tokens by shape, so the payload length and the segments must match. |

Read at the tags: jwtninja 1.1.0, Django 5.2.1 `django/contrib/auth/hashers.py`.
