# Pre-registration: spring-to-fastapi

Written before any port file exists and committed on its own. After the port starts, sections above "Amendments" stay
as they are; changes go under "Amendments". Cards: `harness/contrib/pack/1-original.md` and
`harness/contrib/pack/2-prereg.md`.

## Application

- Repository: https://github.com/gothinkster/spring-boot-realworld-example-app
- Commit: ee17e31aafe733d98c4853c8b9a74d7f2f6c924a (the commit `packs/spring-to-nestjs`, `spring-to-go`,
  `spring-to-axum` and `spring-to-ktor` prove)
- Licence: MIT, `LICENSE` at that commit
- What it is and who uses it: the reference Spring Boot implementation of the RealWorld (Conduit) API (Spring Boot 2.6,
  Spring Security, MyBatis, SQLite, JWT), 1,603 stars and 1,074 forks on GitHub (17 Dec 2026); a common template for
  Spring APIs
- Size: 19 REST endpoints (users, user, articles, feed, favorites, comments, profiles, tags); `/graphql` also exists
- Candidates you looked at and why you did not use them: the wanted entry names spring-petclinic/spring-petclinic-rest
  (Apache-2.0, JPA, about 40 endpoints). Not taken for the first application: the original above already has a proven
  rig, corpus and config and four ports (NestJS, Go, Axum, Ktor), so a FastAPI port is judged by the same requests and
  its result reads side by side with theirs. spring-petclinic-rest is a good second application (JPA and Hibernate
  instead of MyBatis, Spring Data REST style errors).

## Proof kind and setup

- Kind: api (`harness/contrib/pack-api.md`)
- Original: built from its pinned commit with Gradle in Docker (Java 11), the same `rig/Dockerfile.old` as the four
  proven Spring proofs; its own SQLite file, created at start; a reset is a fresh file; no seed, no fixed clock
  (timestamp values are masked by the judge, their shape is kept).
- Port: Python 3.12, FastAPI 0.168 on Starlette 1.10 and uvicorn 0.58 (h11), the versions `packs/express-to-fastapi`
  is calibrated on; its own SQLite file with the original's Flyway DDL. FastAPI routes the 19 controller methods with
  their path parameters. What Spring answers before and around a controller (Tomcat and StrictHttpFirewall, the
  header writers, CorsFilter, the token filter, the URL rules, MVC's 404, 405, OPTIONS and HEAD) is one raw ASGI layer
  in front of FastAPI, as in `packs/express-to-fastapi`. Read in the pinned sources before this was written:
  Starlette 1.10's `CORSMiddleware` (`starlette/middleware/cors.py`) passes a request without `Origin` through
  untouched and refuses a preflight with 400 `Disallowed CORS headers` unless every requested header is allowed; its
  router answers a known path with another method with 405 and a JSON body; FastAPI 0.168's `HTTPBearer`
  (`fastapi/security/http.py`) wants the `Bearer` scheme and answers 401 with `WWW-Authenticate: Bearer`.
- Request bodies: no Pydantic model. Spring reads them with Jackson and `UNWRAP_ROOT_VALUE` and coerces scalars to
  strings (`"password": 12345` is the text `12345`), where a Pydantic `str` field refuses a number with FastAPI's 422
  `{"detail": [...]}`. The port reads the bytes, checks the media type as Spring's converters do and parses with
  Python's `json` module kept to what Jackson accepts (number text kept as written, `NaN` refused, one root object,
  trailing text ignored).
- Data layer: **SQLAlchemy 2.1 Core** over the standard library's `sqlite3` driver. Writes through Core statements,
  the read side as the mapper XML's SQL text, because the row order of the original's unordered statements comes from
  SQLite's plan for that text. Checked before this was written (SQLAlchemy 2.1.10): an empty expanding bind parameter
  in `text("... in :ids")` runs and returns no rows, and `column.in_([])` renders
  `IN (SELECT 1 FROM (SELECT 1) WHERE 1!=1)`; MyBatis' empty `<foreach>` is a SQL error and the original answers 500,
  so the port checks each list before the statement.
- JWT: PyJWT (HS512, the original's secret); bcrypt: the `bcrypt` package (cost 10, `$2a$`), with the input cut at
  72 bytes first, because `bcrypt` 5 raises on longer input where Spring Security 5.6's `BCrypt` ignores the rest.
- Runner: a hosted GitHub ubuntu runner (workflow "API proof (hosted)"); nothing is built on a maintainer's machine.

## What will be compared

The same corpus as `examples/api-spring-to-ktor`, imported and not copied: the RealWorld Bruno collection (its `/api`
prefix removed at fetch time), the 67 `flow/` requests of `examples/api-spring-to-nestjs` and the 11 `cors/` and 32
`edge/` requests of `examples/api-spring-to-go` through `examples/adapters/config-requests`, the generated probes, the
six logical tables and the access matrix of that config. Headers: the judge's default list since #502 (every header a
client acts on: caching, `vary`, CORS, browser protections, `allow`, `accept`, content-type parameters, cookies), with
the `Expires` rule of #645, plus the names that config lists.

| Id | Request or state | How it is reached | Why it matters |
|---|---|---|---|
| R1 | Register, login, current user, update user | Bruno `auth/*`, `flow/01-06b`, `edge/01-05`, `edge/17-24` | Bean Validation texts (422), bcrypt's 72-byte input, the plaintext password stored on update, the token echoed back, Jackson's number text and trailing input |
| R2 | Article create, read, update, delete, list, feed, pagination | Bruno `articles/*`, `feed/*`, `pagination/*`, `flow/07-30`, `edge/06-14`, `edge/25`, `edge/32` | HashSet tag order, the `id` and `cursor` keys, MyBatis row order, the empty `in ()` 500, Spring's int conversion, repeated parameters |
| R3 | Favorites, follows, profiles | Bruno `favorites/*`, `profiles/*`, `flow/14-17` | counts, `following`, 404 on unfollow without a relation |
| R4 | Comments | Bruno `comments/*`, `flow/19-22` | 201 and 204, the article author or the comment author may delete |
| R5 | Errors: signed out, bad token, wrong method, unknown route, invalid and missing bodies | Bruno `errors-*`, probes `auth-*`, `body-*`, `field-*`, `method-unsupported`, `unknown-route` | Spring Security answers 401 before routing; 400 and 415 with no body; Spring Boot's error JSON; 405 with `Allow` |
| R6 | What Tomcat and StrictHttpFirewall refuse | `edge/15-16`, `edge/26-31` | Tomcat's 400 page and the firewall's 401 come before every filter: no security headers, no `Vary` |
| R7 | CORS | `cors/01-11` | Spring's DefaultCorsProcessor: `Vary` on every answer, a preflight with a subset of allowed headers, `Invalid CORS request` refusals |
| R8 | Response headers | every response | Spring Security's defaults (`Cache-Control`, `Pragma`, `Expires: 0`, `X-Content-Type-Options`, `X-Frame-Options`, `X-XSS-Protection`), `application/json` without a charset |
| R9 | Database after the run | six logical tables (users, articles, comments, follows, favorites, tags) | rows written, the plaintext password after an update, tag links, the rolled-back null tag |
| R10 | Access matrix | GET endpoints by anonymous, a second user, as written | no door opened |

## Pass criteria

- Every item of the report passes with the project's default thresholds (`failOn: any`).
- No waiver other than the one of the shared Spring config (`corpus-cascade-both-sides`: article creation without
  `tagList` fails on the original, so later requests use a placeholder on both sides); no new waiver, no new
  normalisation beyond that config's (`articles[].tagList` sorted).
- The noise floor (one extra run of the original) is measured and reported as it is.
- At least 12 planted defects with the shared runner (`scripts/api-proof/mutants.mjs`), each caught or missed with a
  reason. Written now, with the result predicted before any run; each is a mistake a FastAPI port of a Spring service
  makes:

| Defect | What it plants | Predicted |
|---|---|---|
| `starlette-cors-middleware` | Starlette's `CORSMiddleware` (any origin, the six methods, the three headers) instead of the Spring-shaped CORS of the layer | caught (`vary` on every answer, `cors/03`, refusal bodies) |
| `security-headers-everywhere` | the security headers also on the firewall's 401 and Tomcat's 400 | caught (`edge/26-30`) |
| `bearer-scheme-only` | only `Bearer` is read from `Authorization` (FastAPI's `HTTPBearer`), not any scheme as `split(" ")[1]` | caught (the corpus sends `Token`) |
| `bad-token-401` | a bad or expired token answers 401, as a `get_current_user` dependency that raises does, instead of reading the request as anonymous | caught (`auth-garbage` probes on public GETs) |
| `pydantic-register-body` | a Pydantic model with `str` fields reads the registration body | caught (`flow/52` sends a numeric password: FastAPI's 422) |
| `starlette-405` | a known path with another method goes to Starlette's router, which answers 405 with a JSON body | caught (`flow/33`) |
| `http-exception-detail` | a missing record answers FastAPI's `HTTPException(404)` (`{"detail": "Not Found"}`) instead of Spring Boot's error JSON | caught |
| `slash-stripped-before-gate` | the URL rules see the path without its trailing slash, so `GET /tags/` is public | caught (`flow/55`) |
| `empty-in-list-false` | SQLAlchemy's empty expanding `IN` is kept, so the feed with no article in the page answers 200 | caught (`flow/42`) |
| `tags-in-request-order` | tags stored in request order instead of `HashSet` order | caught |
| `password-hashed-on-update` | PUT /user hashes the new password (the original stores it as sent) | caught |
| `anonymous-favorites-count` | an anonymous reader gets the real `favoritesCount` of one article (the original answers 0) | caught |
| `comment-delete-any-user` | any signed-in user can delete any comment | caught |
| `415-without-accept` | the 415 answer leaves out `Accept: application/json, application/*+json` | caught (`accept` is compared since #502) |
| `python-strip-for-trim` | `@NotBlank` with Python's `str.strip()` instead of Java's `String.trim()` | caught (`edge/19`: a no-break space username is valid in the original) |
| `python-int-for-param` | `@RequestParam int` read with Python's `int()` instead of Spring's conversion | caught (`edge/09`, `edge/10`: `0x1` and `#1`) |
| `isoformat-dates` | timestamps written with `datetime.isoformat()` (`+00:00`, six digits) instead of Jackson's `.SSSZ` | caught (the judge keeps a timestamp's shape) |
| `unicode-whitespace-slug` | the slug pattern's `\s` left to Python's Unicode-aware `re` (Java's `\s` is ASCII only) | missed: no title in the corpus has a whitespace character outside ASCII |
| `updated-at-written` | PUT /articles/{slug} also writes `updated_at` (the original's mapper never does) | missed: timestamp values are masked and `updated_at` is not a column of the logical tables |
| `pagination-limit-cap` | a limit above 100 is not capped | missed: no request lists more than 100 articles |

- A hosted run on a GitHub runner, and the ledger run from `main` only when every item passes.

## Not compared

- `/graphql` and `/graphiql` (Netflix DGS): the port does not serve them and no request of the corpus uses them.
- Headers the judge leaves out by design (`Date`, `Server`, `Content-Length`, `Connection`, request ids); HSTS, which
  Spring writes on HTTPS only (the rig speaks HTTP).
- Load, latency, memory, start time; concurrent requests (the corpus is sequential).
- Methods other than GET in the access matrix (the shared config's setting).
- Another database engine: SQLite on both sides.
- FastAPI's generated OpenAPI document: the original serves none at `/openapi.json` or `/docs`, so the port turns
  FastAPI's pages off (`/docs` would otherwise answer where Spring answers 401).

## Amendments

<!-- Empty until the port starts. Each change after that: date, what changed, why. Never change a criterion to fit a result. -->
