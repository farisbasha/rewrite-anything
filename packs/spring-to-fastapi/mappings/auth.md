---
when: phase=port|fix, mode=api, area=auth
level: must
check: G16
evidence: examples/api-spring-to-fastapi/port/app/auth.py
---
# JwtTokenFilter, the URL rules, JWT and bcrypt

| id | Spring | FastAPI port | Why |
|---|---|---|---|
| auth.01 | `JwtTokenFilter`: `header.split(" ")[1]` with any scheme, trailing empty strings dropped | `token_of` with `str.split(" ")` and the trailing empties removed; no `HTTPBearer` | The corpus sends `Token <jwt>`; `HTTPBearer` wants `Bearer` and answers 401 with `WWW-Authenticate: Bearer` (defect `bearer-scheme-only`). |
| auth.02 | a missing, bad or expired token, or a user that no longer exists, leaves the request anonymous; the URL rules then decide | the token filter returns None for every failure, in the layer, before the rules | A `get_current_user` dependency that raises 401 on a bad token closes public GETs the original answers (defect `bad-token-401`, probes `auth-garbage`). |
| auth.03 | `authorizeRequests()`: OPTIONS, `/graphql`, `/graphiql`, `POST /users`, `POST /users/login`, `GET /articles/**`, `/profiles/**`, `/tags` are open, except `GET /articles/feed`; anything else without a user is a 401 with no body | `permitted_anonymously(method, raw_path)` in the layer, before any routing | A dependency on the routes would leave unknown routes and wrong methods to Starlette's 404 and 405. |
| auth.04 | jjwt 0.11: HS512 with the secret's bytes, `sub` = user id, `exp` in 24 h | PyJWT `jwt.encode({"sub": id, "exp": ...}, secret, algorithm="HS512")`; `jwt.decode(..., algorithms=["HS512"])`, every exception is "no subject" | The token text differs (PyJWT adds `typ`), which the judge masks; what a token unlocks must not. |
| auth.05 | Spring Security 5.6's `BCrypt`: cost 10, `$2a$`, input bytes after the 72nd ignored; `matches` refuses a stored value that is not bcrypt | `bcrypt.hashpw(raw.encode()[:72], bcrypt.gensalt(10, prefix=b"2a"))`; check `BCRYPT_PATTERN` before `checkpw` | `bcrypt` 5.1 raises `ValueError: password cannot be longer than 72 bytes` (checked in the virtual environment; `edge/01` registers with an 80-byte password); the plaintext password stored by PUT /user must not match (`flow/06b`). |

Calibrated: PyJWT 2.15.1, bcrypt 5.1.0 against jjwt 0.11.2 and Spring Security 5.6.
