---
when: phase=port|fix, mode=api, area=auth
level: must
check: G16
evidence: examples/api-django-to-laravel/port/app/Auth/TokenAuth.php
---
# Passwords, jwt-ninja tokens and TokenAuth in Laravel

| id | Django | Laravel | Why |
|---|---|---|---|
| auth.01 | `PBKDF2PasswordHasher` (Django 5.2.1 `django/contrib/auth/hashers.py`): 1,000,000 iterations, a 22-character salt from `[a-zA-Z0-9]`, `pbkdf2_sha256$<n>$<salt>$<base64>` | `hash_pbkdf2('sha256', ..., 32, true)` and `hash_equals`, the iteration count of a stored hash read from it; never `Hash::make` | Laravel's hasher is bcrypt: other rows, and Django's hashes never verify (planted defect `bcrypt-hasher`). |
| auth.02 | jwt-ninja 1.1.0: a `jwt_ninja_session` row per issued token (`token_urlsafe(32)`), then a PyJWT HS256 token with `type`, `exp`, `user_id`, `session_id`, signed with `SECRET_KEY`; `GET` and `PUT /api/user` issue a new one | the row through the `Session` model, then the token with `hash_hmac('sha256', ...)` and base64url; the rig passes `SECRET_KEY` as `JWT_SECRET` | No JWT package is needed for one algorithm. The named check `sessions` counts the rows (planted defect `session-not-stored`). |
| auth.03 | `TokenAuth`: `Token <t>` or `Bearer <t>`, case-sensitive; on a required route no usable header is 401 `{"errors":{"token":["is missing"]}}` and a bad, expired or session-less token is jwt-ninja's unhandled `APIError` (HTML 500); on a `pass_even` route any failure is anonymous | a call at the top of each view (`TokenAuth::required` / `optional`), before the body is read; decode checks `alg`, the signature, `exp` (required), the payload types, then the session row and an active user; a failure throws (required) or is `null` (optional) | Laravel's `auth` middleware and guards answer 401 (or redirect) for a bad token, on both kinds of route (planted defects `jwt-error-required-401`, `jwt-error-optional-401`). |
| auth.04 | `list_articles` has no `auth=` | never read the token there: `favorited` and `following` are always false | A reader's token changes nothing in the list. |

Read in the jwtninja 1.1.0 sdist: `jwt_ninja/cryptography.py` (`decode_jwt`: HS256, `options={"require": ["exp"]}`),
`types.py` (`JWTPayload`), `models.py` (`Session`), `settings.py` (`ACCESS_TOKEN_EXPIRE_SECONDS` 300,
`SESSION_EXPIRE_SECONDS` 365 * 3600).

Not covered: PyJWT's leeway and `nbf`/`iat` checks (the port's tokens never carry them), a refresh token (no route
issues one).

Calibrated: jwtninja 1.1.0, PyJWT, Django 5.2.1, PHP 8.4 `hash`.
