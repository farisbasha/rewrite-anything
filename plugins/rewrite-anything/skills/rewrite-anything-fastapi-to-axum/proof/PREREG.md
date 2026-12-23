# Pre-registration: fastapi-to-axum

Written before any port file exists and committed on its own. After the port starts, sections above "Amendments" stay
as they are; changes go under "Amendments". Cards: `harness/contrib/pack/1-original.md` and
`harness/contrib/pack/2-prereg.md`.

## Application

- Repository: https://github.com/nsidnev/fastapi-realworld-example-app
- Commit: 029eb7781c60d5f563ee8990a0cbfb79b244538c (the newest commit, 21 Aug 2022; the repository is archived)
- Licence: MIT, `LICENSE` at that commit ("Copyright (c) 2019 Nik Sidnev")
- What it is and who uses it: the FastAPI implementation of the RealWorld (Conduit) API listed by the RealWorld
  project: FastAPI 0.79, pydantic 1.9, asyncpg with raw SQL through aiosql and PyPika, Alembic, PostgreSQL. 3,098 stars
  and 743 forks on GitHub (22 Dec 2026); widely copied as a layout for FastAPI services (routes, dependencies,
  repositories, schemas).
- Size: 19 endpoints (users, user, profiles, articles, feed, favorites, comments, tags) behind FastAPI dependencies
  (`app/api/dependencies/`), pydantic 1 request models with `EmailStr`, `HttpUrl` and camelCase aliases, its own error
  handlers (`app/api/errors/`), a CORS middleware, and the routes FastAPI adds (`/docs`, `/redoc`, `/openapi.json`).
- Candidates you looked at and why you did not use them:
  - fastapi/full-stack-fastapi-template (MIT, the wanted entry's sample): FastAPI 0.115+ with pydantic 2 and SQLModel,
    a React front end, Traefik and SMTP in its compose file; pydantic 2 answers differ from the pydantic 1 that most
    running FastAPI services were written against, and its backend needs the e-mail settings to start. A good second
    application (pydantic 2) for this pack.
  - lujakob/nestjs-realworld-example-app and other non-FastAPI RealWorld apps: not FastAPI.
  - tiangolo/full-stack-fastapi-postgresql (the template's predecessor): archived, Celery and a front end; the API is
    small next to its infrastructure.
  - Other FastAPI RealWorld apps on GitHub: under 100 stars each, or without a licence file.

## Proof kind and setup

- Kind: api (`harness/contrib/pack-api.md`).
- **The original as pinned, measured before this file.** `rig/Dockerfile.old` builds it from the pinned commit on
  `python:3.9.10-slim` (the project's own Dockerfile) and installs exactly the versions of its `poetry.lock`
  (category main) with `pip install --no-deps`, because `poetry==1.1`, which the project's Dockerfile installs, no longer
  resolves; colorama and win32-setctime are left out (Windows only). It starts as the project does
  (`alembic upgrade head`, then uvicorn), on the rig's host and port. No file of the original is changed.
  The A/A check (the original on both sides, the corpus below, probes on, one noise run; scratch branch
  `fastapi-axum/aa`, hosted runs 50967661438 and 50968510234) gave **1025 of 1025 items, 0 findings, noise floor 0 of
  988 requests** in the second run. The first run found 26 `location` differences: Starlette writes the trailing-slash
  redirect from the `Host` header, which carried each side's own port; the rig now puts one nginx front before both
  sides that sends `Host: conduit.test` to each (`rig/nginx.conf`, paths passed through unchanged).
- Rig: one PostgreSQL 17 container with a database per side; each side creates its tables at start (the original with
  its Alembic migration); a reset empties the seven tables and restarts the identity counters. No seed, no fixed clock
  (timestamp values are masked by the judge, their shape is kept). Both sides get the same `SECRET_KEY`.
- Port: Rust 1.92, Axum 0.8 (http1) as the HTTP server, Tokio, sqlx-postgres 0.8 with runtime queries, over the
  original's tables and its SQL text (the aiosql files and the statements PyPika builds), because the row order of its
  unordered statements comes from PostgreSQL's plan for that text. What FastAPI, Starlette, pydantic 1 and uvicorn do
  around the endpoints is ported as behaviour, each part citing the file of the pinned library it follows: Starlette
  0.19.1's router (first full match, the first partial match answers 405, the trailing-slash redirect built from the
  `Host` header and quoted), its `CORSMiddleware` with `allow_origins=["*"]` and credentials, FastAPI 0.79.1's body
  reading (JSON only for `application/json` and `+json`, Python's `json` error texts with the document in `ctx`) and
  dependency solving (sub-dependencies first, in declaration order; a raised error stops the request; validation errors
  of a failed dependency are collected again where it is used again), and pydantic 1.9.2's validators and error texts
  (`str` takes numbers and booleans as `str(v)`, `orm_mode` models read attributes of a non-dict, `EmailStr` through
  email-validator 1.1.3, `HttpUrl`). Passwords: bcrypt `$2b$`, cost 12, over the stored salt plus the password as
  passlib 1.7.4 does; JWT HS256 as PyJWT 2.4 writes and reads it; slugs as python-slugify 6.1.2 makes them.
- Runner: GitHub-hosted ubuntu runners (workflow "API proof (hosted)"; planted defects "API seeded defects (hosted)");
  nothing is built on a maintainer's machine.

## What will be compared

The RealWorld Bruno collection, the requests of `examples/api-express-to-fastify` (30 `flow/`), `api-express-to-go`
(60 `edge/`, 5 `cors/`), `api-express-to-axum` (26 `quirks/`) and `examples/corpora/realworld-edges.api.json` (30,
under `/api`), imported through `examples/adapters/config-requests`, not copied; 128 new `fapi/` requests written for
this original's FastAPI and pydantic behaviour (`examples/api-fastapi-to-axum/fastapi-vs-axum.api.json`); the
generated probes (up to 8 per request); six logical tables and three counts read from each side's database; an access
matrix of GET requests by anonymous and a second user. Headers: the judge's default list since #502 (every header a
client acts on: `location`, `allow`, `vary`, CORS, caching, content-type parameters, cookies), with the `Expires` rule
of #645.

| Id | Request or state | How it is reached | Why it matters |
|---|---|---|---|
| R1 | Register, login, current user, update user | Bruno `auth/*`, `flow/01-06`, `fapi/01-21`, `fapi/45-56`, `edges/case-*` | pydantic 1 coercion (`4242` and `true` become `"4242"` and `"True"`), `EmailStr` (domain lower-cased, local part kept), `HttpUrl` texts, the salted bcrypt input cut at 72 bytes, `bio` and `image` that cannot be cleared |
| R2 | Request bodies | `fapi/22-35`, probes `body-*` | JSON only for `application/json` and `+json`; Python's `json` error texts and `ctx` (`doc`, `pos`, `lineno`, `colno`); a non-object body as a missing field; `NaN`, duplicate keys |
| R3 | The `Authorization` header | `fapi/36-44`, probes `auth-*` | 403 for a missing header, a scheme other than `Token`, extra spaces or a bad token, also on public routes |
| R4 | Articles: create, read, update, delete, list, feed, pagination | Bruno `articles/*`, `feed/*`, `pagination/*`, `flow/07-30`, `edge/*`, `fapi/57-89` | slugs from python-slugify (transliteration, HTML entities), an existing slug 400, `tagList` coercion and duplicates, `articlesCount` = the page length, the query errors of `limit` and `offset`, a limit beyond 64 bits (500), unordered lists |
| R5 | Favorites, follows, profiles | Bruno `favorites/*`, `profiles/*`, `fapi/73-78`, `fapi/90-95` | 400 texts for repeats and self-follows, `following`, counts |
| R6 | Comments | Bruno `comments/*`, `fapi/96-105` | 201 and 204, `comment_id` validation reported twice (the dependency is used twice), the comment of another article 404 |
| R7 | Routing and errors | `fapi/109-122`, probes `method-unsupported`, `unknown-route` | `{"errors": [...]}` from the original's handler for 404 and 405 (no `Allow`), the 307 slash redirect and its quoted `Location` (also with `X-Forwarded-Proto`), no HEAD on GET routes, `PUT /articles/feed` reaching `/{slug}` |
| R8 | CORS | `cors/*`, `fapi/123-128` | `*` without a cookie, the origin and `Vary: Origin` with one, preflight 200 `OK` mirroring the requested headers, no CORS headers on a 500 |
| R9 | Response headers | every response | `application/json` without a charset, `text/plain; charset=utf-8` on the plain answers |
| R10 | Database after the run | users, articles (with tags and whether `updated_at` moved), comments, follows, favorites, tags; counts of updated users and the last article and comment ids | rows written, the trigger's `updated_at`, ids used by failed inserts |
| R11 | Access matrix | GET endpoints by anonymous and a second user | no door opened or closed |

## Pass criteria

- Every item of the report passes with the project's default thresholds (`failOn: any`).
- One waiver, the shared RealWorld one (`corpus-cascade-both-sides`): the Bruno collection's `errors-articles/12`
  expects a second article with the same title to get its own slug; this original answers 400, so `slug2` never
  exists on either side and the request that uses it is sent to both with the placeholder. No other waiver, no
  normalisation beyond the judge's defaults.
- The noise floor (one extra run of the original) is measured and reported as it is; the A/A run above says 0.
- At least 12 planted defects with the shared runner (`scripts/api-proof/mutants.mjs`), each caught or missed with a
  reason. Written now, with the result predicted before any run; each is a mistake an Axum port of a FastAPI service
  makes:

| Defect | What it plants | Predicted |
|---|---|---|
| `detail-key` | validation errors under `detail` (FastAPI's default handler) instead of the original's `errors` | caught (every 422) |
| `pydantic2-texts` | pydantic 2's texts and types (`Field required`, `missing`) instead of pydantic 1's | caught (`fapi/07`) |
| `strict-str` | a JSON number for a `str` field refused, as serde's `String` does | caught (`fapi/03`) |
| `bool-lower-case` | `true` read into a `str` field as `"true"` instead of Python's `"True"` | caught (`fapi/62`) |
| `serde-json-errors` | serde_json's error message for a body that is not JSON | caught (`fapi/22`) |
| `json-any-content-type` | the body read as JSON whatever its content type | caught (`fapi/27`) |
| `auth-before-body` | the `Authorization` header checked before the body is parsed | caught (a bad JSON body without a token: 422 in the original) |
| `axum-405` | Axum's 405 (empty body, `Allow`) for a known path with another method | caught (`fapi/113`) |
| `no-slash-redirect` | a trailing slash answered 404 instead of the 307 redirect | caught (`fapi/109`) |
| `head-on-get` | HEAD answered on GET routes, as Axum's `get()` does | caught (`fapi/114`) |
| `bearer-accepted` | `Bearer` read as well as `Token` | caught (`fapi/37`) |
| `bad-token-anonymous` | a bad token on a public route read as anonymous | caught (`fapi/43`) |
| `dependency-error-once` | a failed dependency's validation error reported once | caught (`fapi/100`) |
| `count-total` | `articlesCount` as the number of matching articles instead of the page length | caught (`edges/feed-08`) |
| `email-lower-case` | the whole e-mail lower-cased instead of the domain only | caught (`fapi/14`) |
| `tags-sorted` | an article's tags read with `ORDER BY tag` | caught (`fapi/57`) |
| `slug-ascii-only` | non-ASCII letters dropped from the slug instead of transliterated | caught (`fapi/57`) |
| `cors-star-with-cookie` | `Access-Control-Allow-Origin: *` also for a request with a cookie | caught (`fapi/124`) |
| `url-scheme-422` | an `image` with a scheme other than http(s) answered 422; the original fails with 500 (the error's `ctx` holds a set, which its JSON handler cannot write) | caught (`fapi/46`) |
| `huge-limit-422` | a `limit` beyond 64 bits answered 422 instead of the original's 500 | caught (`fapi/86`) |
| `no-updated-trigger` | the tables created without the `updated_at` trigger | caught (database `articles.updated`, `users_updated`) |
| `salt-not-prefixed` | the password hashed without the stored salt in front | missed: each side checks its own hashes, and the tables show only the hash's prefix and the salt's length |
| `feed-unordered` | the feed read without `ORDER BY a.created_at` | missed: rows come back in insertion order, which is the creation order in every request of the corpus |

- A hosted run on a GitHub runner, and the ledger run from `main` only when every item passes.

## Not compared

- FastAPI's generated documentation (`/docs`, `/redoc`, `/openapi.json`): a large generated document; the port does not
  serve it and no request of the corpus uses it.
- Headers the judge leaves out by design (`Date`, `Server`, `Content-Length`, `Connection`).
- What uvicorn and h11 answer to malformed HTTP before the application, and what the nginx front does to it.
- Titles whose transliteration differs between Unidecode (GPL, which python-slugify uses) and the port's
  transliteration table beyond the characters the corpus sends.
- E-mail domains outside ASCII (IDNA 2008 rules of the `idna` package).
- Load, latency, memory, start time; concurrent requests (the corpus is sequential).
- Methods other than GET in the access matrix.
- Another database engine: PostgreSQL 17 on both sides.

## Amendments

<!-- Empty until the port starts. Each change after that: date, what changed, why. Never change a criterion to fit a result. -->

- 22 Dec 2026: the rig's `restart` (used only by the planted-defect runner) restarts the original on a fresh schema
  too, not only the port. In the first planted-defect run (50976002569) the original, kept running across 24 runs,
  returned an article's tags in another order than in its first run (PostgreSQL chose another plan for the unordered
  tag query once the tables had statistics), while each patched port started fresh: 20 runs reported that order
  for a defect that did not touch it. No criterion, comparison or prediction changed.
- 23 Dec 2026 (issue 937): the corpus also imports `examples/corpora/realworld-lists.api.json` (21 articles by one
  author, three comments), and the rig's PostgreSQL runs with `autovacuum=off`. With the list requests the original's
  noise run returned tags in another order than its first run on 27 requests: the reset truncates the tables, and the
  statistics autoanalyze wrote in the run before survived it, so PostgreSQL chose another plan for the unordered tag
  query. Without autovacuum every run plans from empty statistics. The original's tag order is not defined by its
  SQL (no `ORDER BY`); what the proof compares is the order under that fresh-database plan, which both sides get
  because the port sends the same SQL text. No criterion, comparison or prediction changed.
