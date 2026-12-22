---
when: phase=plan|port|fix, mode=api, area=routing|auth|errors|data
level: must
check: review
evidence: https://github.com/nsidnev/fastapi-realworld-example-app/tree/029eb7781c60d5f563ee8990a0cbfb79b244538c
---
# What the original does that a port must keep

Read in the original at its pin (`app/main.py`, `app/api/errors/`, `app/api/dependencies/`, `app/models/`,
`app/db/queries/sql/`) and in the pinned libraries it runs on (FastAPI 0.79.1, Starlette 0.19.1, pydantic 1.9.2,
uvicorn 0.18.2), and seen on the original against itself (A/A runs in [PREREG.md](../proof/PREREG.md)). Each row is
behaviour and the Axum default that answers differently; the Axum rules come from this pack's port log.

| id | The original | Axum's default | Why it matters |
|---|---|---|---|
| keep.01 | Every `HTTPException` (404, 405, 400, 403, the routing ones included) answers `{"errors": [detail]}` and drops the exception's headers (`app/api/errors/http_error.py`), so a 405 has no `Allow` | 405 with `Allow` and an empty body; 404 with an empty body | Probes `method-unsupported` and `unknown-route` reach every route. |
| keep.02 | A validation error answers 422 `{"errors": [{"loc", "msg", "type", "ctx"?}]}` with pydantic 1's texts (`app/api/errors/validation_error.py`); FastAPI's default would say `detail` | `Json` rejections: 400, 415 or 422 with plain text | Every bad body and query of the corpus. |
| keep.03 | The body is JSON only with no content type, `application/json` or `application/*+json` (FastAPI 0.79.1 `routing.py`); any other body is read as missing; a body that is not JSON answers 422 with Python's `json` message and the whole body in `ctx.doc` | `Json` refuses another content type with 415 | Probes `body-wrong-content-type`, `body-bad-json`. |
| keep.04 | Dependencies run before path, query and body validation, sub-dependencies first in declaration order; the first `HTTPException` ends the request (`fastapi/dependencies/utils.py` `solve_dependencies`) | extractors run in the handler's argument order and each rejects on its own | A missing article (404) or token (403) wins over a bad body (422); a bad JSON body wins over both, because it is parsed before. |
| keep.05 | `Authorization` must be `Token <jwt>`: no header or an empty one 403 `authentication required`, another scheme or not exactly one space 403 `unsupported authorization type`, a bad token 403 `could not validate credentials`, also on public routes | | `fapi/36-44`. |
| keep.06 | pydantic 1 `str` fields take numbers and booleans as Python's `str(v)` (`4242`, `1.5`, `True`); request models with `orm_mode` read the attributes of a non-object value | serde `String` refuses a number | `flow/52`-style numeric passwords, `fapi/03`, `fapi/10`, `fapi/62`. |
| keep.07 | `EmailStr` keeps the local part and lower-cases the domain; the stored and looked-up e-mail is that form | | `fapi/14-15`, `edges/case-*`. |
| keep.08 | Unordered SQL (article lists, tags of an article, comments, all tags): PostgreSQL's order for the original's SQL text | an `ORDER BY` added for neatness | The order is visible in every list. |
| keep.09 | `articlesCount` is the number of articles on the page, not the number that match | | `edges/feed-08`. |
| keep.10 | Starlette redirects a path that only matches with or without a final `/` with 307 to an absolute URL built from the `Host` header and quoted; no route answers HEAD | Axum answers HEAD on `get()` routes and 404 on the other slash form | `fapi/109-114`. |
| keep.11 | CORS: any origin; `*` unless the request has a cookie, then the origin and `Vary: Origin`; a preflight is 200 `OK` mirroring the requested headers; an unhandled error is a plain 500 without CORS headers | | `cors/*`, `fapi/123-128`. |
