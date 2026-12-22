---
when: phase=scaffold|port|fix, mode=api, area=global|routing|errors
level: must
check: review
evidence: examples/api-fastapi-to-axum/port/src/main.rs
---
# Starlette's router and middleware in Axum

FastAPI 0.79 answers many requests before an endpoint runs: the router (Starlette 0.19 `routing.py`), the trailing
slash redirect, `CORSMiddleware` and `ServerErrorMiddleware`. Axum's router answers all of them differently. Keep Axum
as the HTTP server and put one fallback handler in front that does what Starlette does, in Starlette's order.

| id | FastAPI / Starlette | Axum | Why |
|---|---|---|---|
| routing.01 | Routes are tried in `app.routes` order; a full match (path and method) wins, else the first path-only match answers 405 through the app's own handler, else 404 | one `Router::fallback`, a table of `(path, methods, endpoint)` and Starlette's regex per path (`{name}` is `[^/]+`) | Axum's own 405 has `Allow` and no body; the original's has the app's body and no `Allow`. |
| routing.02 | Each `@router.get/post/...` is its own route with one method; GET routes do not answer HEAD | list one method per row; never add HEAD | Axum's `get()` answers HEAD. |
| routing.03 | The path matched is `unquote(raw_path)`; Python's `$` also matches before one final `\n` | percent-decode before matching; end the regex with `\n?$` | `%2F` in a slug and `%0A` at the end reach routes in the original. |
| routing.04 | No match: if the path with its final `/` removed (or added) matches any route, 307 to `quote(scheme://Host + path + ?query)` with Starlette's safe characters; empty body, no content type | build the URL from the `Host` header and the last `X-Forwarded-Proto` (uvicorn's proxy headers) | `fapi/109-112`. |
| routing.05 | FastAPI's docs routes (`/openapi.json`, `/docs`, `/docs/oauth2-redirect`, `/redoc`) are routes: a POST to them is 405, a GET is the page | keep them in the table so the 405 and the redirect match | The pages themselves are not compared. |
| routing.06 | `CORSMiddleware(allow_origins=["*"], allow_credentials=True)` answers a preflight (`OPTIONS` with `Origin` and `Access-Control-Request-Method`) on any path: 200 `OK` or 400 `Disallowed CORS method`, the origin echoed, requested headers mirrored, `Max-Age: 600` | answer it first in the fallback, before routing | `cors/*`, `fapi/123-128`. |
| routing.07 | Simple responses get `Access-Control-Allow-Origin: *` and credentials `true`; with a `Cookie` header the origin and `Vary: Origin` | add them after the endpoint, only when the request has `Origin` | `fapi/124`. |
| routing.08 | An unhandled exception is `ServerErrorMiddleware`'s plain `Internal Server Error` (`text/plain; charset=utf-8`), outside the CORS middleware: no CORS headers | an `Answer::ServerError` that skips the CORS step | Several 500s are behaviour here (routing.08, valid.08, data.05). |

Calibrated: FastAPI 0.79.1, Starlette 0.19.1, uvicorn 0.18.2, axum 0.8.
