---
when: phase=port|fix, mode=api, area=global|headers
level: must
check: G16
evidence: examples/api-spring-to-fastapi/port/app/spring.py
---
# Spring Security's headers and CorsFilter in the ASGI layer

With Spring Security's defaults, HeaderWriterFilter (before CorsFilter) writes six headers on every answer of the
filter chain, and CorsFilter adds `Vary` to every answer it sees. Starlette has neither, and its `CORSMiddleware`
answers differently (Starlette 1.10 `middleware/cors.py`: it passes a request without `Origin` untouched and refuses
a preflight with 400 `Disallowed CORS headers` unless every requested header is allowed).

| id | Spring Boot 2.6 / Spring Security 5.6 | FastAPI port | Why |
|---|---|---|---|
| headers.01 | `Cache-Control: no-cache, no-store, max-age=0, must-revalidate`, `Pragma: no-cache`, `Expires: 0`, `X-Content-Type-Options: nosniff`, `X-XSS-Protection: 1; mode=block`, `X-Frame-Options: DENY` on every answer after the firewall, error pages and CORS refusals included | wrap `send` once, after the Tomcat and firewall checks, so the six headers go on every later response start | Compared on every response since #502; `Expires: 0` is an invalid date, which the judge reads as "already expired" on both sides (#645). |
| headers.02 | CorsFilter: `Vary: Origin`, `Vary: Access-Control-Request-Method`, `Vary: Access-Control-Request-Headers` on every answer; a cross-origin preflight answered with 200, `Access-Control-Allow-Origin: *`, the six methods and only the requested headers that are configured; a refusal is 403 `Invalid CORS request` with no content type | a small ASGI class of the port (`SpringCors`) between the header writer and the token filter | `CORSMiddleware` gives none of these answers (defect `starlette-cors-middleware`); the preflight `cors/02` to `/articles/feed` passes before the URL rules. |
| headers.03 | Tomcat's 400 page says `Content-Type: text/html;charset=utf-8` and `Content-Language: en` | write both on the Tomcat answer, nothing else | `content-language` is compared. |
| headers.04 | Jackson's converter writes `application/json` without a charset | `Response(body, status, media_type="application/json")` | Starlette adds `charset=utf-8` only to `text/*` media types; the judge compares content-type parameters. |

Calibrated: Starlette 1.10.0, Spring Security 5.6, Tomcat 9.
