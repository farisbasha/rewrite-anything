---
when: phase=scaffold|port|fix, mode=api, area=global|routing|errors
level: must
check: G16
evidence: examples/api-spring-to-fastapi/port/app/spring.py
---
# Spring's filter chain and MVC as one ASGI layer in front of FastAPI

Spring answers many requests before a controller runs, on the raw path. Write those layers as a raw ASGI layer that
wraps the FastAPI app, in Spring's order, and let FastAPI see only requests a controller method takes. Evidence: the
port's `app/spring.py`, the port log entries and the planted defects named in each row.

| id | Spring | FastAPI port | Why |
|---|---|---|---|
| routing.01 | Tomcat (`%2F`, `%5C`: its HTML 400) and StrictHttpFirewall (`;`, `%25`, `%2E`, `%00`, `//`, `.` segments: a bare 401) answer before every filter; every other answer passes Spring Security's filters | check `scope["raw_path"]` first in the layer and answer with the unwrapped `send`; wrap `send` with the security headers only after these checks | uvicorn passes these paths on and Starlette matches the decoded `scope["path"]`; headers on the firewall's 401 are findings (defect `security-headers-everywhere`). |
| routing.02 | Spring Security matches the raw path exactly; MVC 5 matches with one trailing slash removed | the URL rules read the raw path; strip one trailing slash only to pick the controller, then hand FastAPI the route's own path with `redirect_slashes=False` | `GET /tags/` without a token is a 401 in the original (`flow/55`, defect `slash-stripped-before-gate`); Starlette would answer 307. |
| routing.03 | an unknown route or a wrong method without a user is a 401; with a user, Spring Boot's 404 page or a 405 with `Allow` and no body; OPTIONS on a known path is 200 with `Allow` | a table of the original's mappings in the layer decides 404, 405 and OPTIONS; FastAPI gets only a request whose method and path a controller takes | Starlette's router answers a known path with another method with 405 `{"detail":"Method Not Allowed"}` (defect `starlette-405`); a dependency never runs for an unknown route. |
| routing.04 | Spring MVC answers HEAD for every GET mapping; Spring Security's rules see `HEAD`, which no `GET` matcher permits | the layer checks the rules with the method as sent, then hands FastAPI a GET and drops the body it answers | FastAPI's `APIRoute` adds no HEAD; an anonymous `HEAD /tags` is a 401 in the original (`flow/54`). |
| routing.05 | Spring Boot's error JSON (`timestamp` with `+00:00`, `status`, `error`, `path` as sent, no `message`) for 403, 404 and 500; 400 and 415 with no body | one exception type for every stop, caught in an `APIRoute` subclass around each controller; any other exception is the 500 page there | FastAPI's `HTTPException` answers `{"detail": ...}` (defect `http-exception-detail`); an `@app.exception_handler(Exception)` answers from Starlette's outermost middleware, outside the layer's headers. |
| routing.06 | the original serves no OpenAPI document and no docs pages | `FastAPI(docs_url=None, redoc_url=None, openapi_url=None)` | `/docs` and `/openapi.json` would answer 200 where Spring answers 401. |

Calibrated: FastAPI 0.168.2, Starlette 1.10.0, uvicorn 0.58.0 (h11), Spring Boot 2.6.3.
