# Pre-registration: express-to-fastapi

Write this file before any port file exists and commit it on its own: `rwa pack done express-to-fastapi` checks that its commit
comes before the first port commit. After the port starts, never edit a section above "Amendments": add an amendment
instead. Cards: `harness/contrib/pack/1-original.md` and `harness/contrib/pack/2-prereg.md`.

## Application

<!-- The original application, as it is upstream. Keep every line. -->

- Repository: https://github.com/TonyMckes/conduit-realworld-example-app (the `backend/` folder)
- Commit: 5e127d8569b300e0a21dc2c20ea680da4967b1aa
- Licence: MIT, `LICENSE` at the repository root at that commit ("MIT License, Copyright (c) 2021 RealWorld")
- What it is and who uses it: the RealWorld (Conduit) backend on Express 5, Sequelize 6 and Postgres. It is already the
  original of `express-to-fastify`, `express-to-hono`, `express-to-nestjs`, `express-to-go` and `express-to-axum`, so the
  FastAPI port is judged on the same original and the same requests as those five.
- Size: 19 endpoints (users, current user, articles with feed, tag, author and favourited filters, favourites, comments,
  profiles with follow, tags), the `GET /` status answer and the catch-all 404.
- Candidates you looked at and why you did not use them: a new Express application (the lane brief asks for the
  proven original, corpus and waiver of the express-to-* packs, so the original stays this one); the Flask and Django
  RealWorld originals of `flask-to-fastapi` and `django-to-fastapi` (they are Python already).

## Proof kind and setup

- Kind: api (card `harness/contrib/pack-api.md`).
- Setup: the original is built from the pinned commit in a container (as in `examples/api-express-to-go/rig/Dockerfile.old`),
  each side with its own Postgres 17 from a clean reset; Sequelize creates the schema at start (`sync({ alter: true })`),
  no seed. The port is Python 3.12: FastAPI with Starlette and uvicorn, SQLAlchemy 2 on psycopg 3 against the same
  Postgres, the `bcrypt` package. The port's SQLAlchemy models create the schema Sequelize creates (the same tables,
  column types, keys and foreign key actions), so the logical tables are read with one SQL per table on both sides. No
  clock or random seed: timestamps and ids are masked by the comparator (their shape is compared).
- Corpus, all of it imported unchanged:
  - the RealWorld conformance collection (Bruno, at the spec commit in `pins.env`);
  - through `examples/adapters/config-requests`, the hand-written requests of three proven configs of this original:
    `examples/api-express-to-fastify/express-vs-fastify.api.json` (30 `flow/` requests),
    `examples/api-express-to-go/express-vs-go.api.json` (`edge/` and `cors/`) and
    `examples/api-express-to-axum/express-vs-axum.api.json` (`quirks/`);
  - the generated probes (`maxPerRequest: 8`), the access matrix with the `other-user` role, one noise run.
  Pair-specific requests may be added in this proof's own config; each addition is listed in an amendment.
- Compared headers: the list of the express-to-go and express-to-axum configs (`content-type`, `www-authenticate`,
  `allow`, `location`, `vary`, `access-control-allow-origin`, `-methods`, `-headers`, `-max-age`), on top of the judge's
  default header families (#502, with the `Expires` rule of #645).

## What will be compared

<!-- One row per request group (api) or per state (web, app). At least three rows. Errors, empty lists and signed-out
states count: they are where ports differ. -->

| Id | Request or state | How it is reached | Why it matters |
|---|---|---|---|
| users | register, login, current user, update user | collection `auth/*`, `errors-auth/*`, `flow/01` to `flow/06`, `edge/01` to `edge/18` | bcrypt, JWT, the original's 422/404 texts, its 500 on `PUT /api/user` without a password, JavaScript values (numbers, arrays, objects) where strings are expected |
| articles | create, read, update, delete, list with tag/author/favourited filters, pagination | collection `articles/*`, `pagination/*`, `flow/07` to `flow/13`, `edge/19` to `edge/36`, `edge/55` to `edge/57` | Sequelize's `findAndCountAll` counts joined tag rows; `limit` defaults to 3; `offset` is multiplied by `limit`; `parseInt` and `*` on query strings |
| feed | feed of followed authors, empty feed | collection `feed/*`, `flow/18` | `IN (NULL)` for no followed author; signed-in only |
| favourites | favourite, unfavourite, twice in a row, counts | collection `favorites/*`, `flow/14`, `quirks/23`, `quirks/24` | favourite state and counts in every article answer |
| comments | create, list, delete by author and by another user | collection `comments/*`, `flow/19` to `flow/22`, `edge/37` to `edge/40` | 403 texts; a comment id that is not an integer is a Postgres error answered as 500 |
| profiles | get, follow twice, unfollow, unknown user | collection `profiles/*`, `feed/04`, `feed/12`, `quirks/25`, `quirks/26` | `followersCount` the original adds |
| tags | all tags, empty list | collection `tags/*` | tags created only when longer than 2 characters |
| routing | case and trailing slash in paths, `PUT /api/articles/feed`, a malformed `%` escape, `HEAD`, `OPTIONS` anywhere, unknown routes and methods | `edge/41` to `edge/52`, `quirks/01` to `quirks/05`, `quirks/08`, `quirks/16`, `quirks/21`, `cors/*`, probes `unknown-route`, `method-unsupported` | Express 5 matches paths without case and with an optional trailing slash and answers a wrong method with its HTML 404; Starlette is case-sensitive, redirects slashes and answers 405 |
| errors and probes | no or garbage token, wrong scheme, empty, `null` and bad JSON bodies, wrong content type and charset, wrong types, unknown ids | generated probes, `edge/43` to `edge/54`, `quirks/13` to `quirks/20` | the JavaScript, jsonwebtoken, bcrypt and Postgres messages the original returns as 500 bodies; FastAPI's own 422 `{"detail": [...]}` must never appear |
| headers | `Access-Control-*` and `Vary` on every answer and preflight, `content-type` with its charset, the HTML 404's `Content-Security-Policy` and `X-Content-Type-Options` | every request (the compared headers above) | `cors()` adds its header to every answer, not only to requests with an `Origin` |
| signed out | every GET by an anonymous caller and by a second user | access matrix | no new open door |
| database | users, articles, comments, follows, favorites, tags | six logical tables after the run | rows stored, not only answers |

## Pass criteria

<!-- Fixed now, before any result. The project's default thresholds, never wider ones. -->

- Every item of the report passes at the default comparator settings (`failOn: any`): no high, medium or low finding.
- One waiver only, the one every express-to-* proof carries, copied unchanged: `corpus-cascade-both-sides` (a request
  whose variable was never captured on either side because the original fails earlier in the collection; it excuses a
  missing variable on both sides, never a difference between them). No other waiver, no normalisation added for this port.
- Noise floor: 0 requests differ between two runs of the original.
- At least 12 planted defects (`examples/api-express-to-fastapi/rig/mutants.json`), each run on its own with
  `scripts/api-proof/mutants.mjs` on the final port, a clean baseline first, every miss written down with its reason in
  `proof/DEFECTS.md`. Planned now, with the prediction (the patch text follows once the port exists, committed before
  the run). The first nine translate the express-to-go and express-to-axum tables into this port; the others are
  mistakes a FastAPI port makes:

| Id | Defect | Prediction |
|---|---|---|
| `article-delete-any-author` | the author check left out of article delete | caught: articles table, status of the 403 requests |
| `comment-delete-any-author` | the author check left out of comment delete | caught: comments table, status of the 403 requests |
| `password-stored-plain` | the password stored without hashing at registration | caught: `users.password` (bcrypt cost) |
| `unauthorized-403` | a missing login answers 403 instead of 401 | caught: status of the signed-out writes |
| `count-distinct` | `articlesCount` counts distinct articles instead of article-tag rows | caught: `articlesCount` of lists with tagged articles |
| `tag-list-missing-is-empty` | an article sent without `tagList` is created with no tags (the original answers 500 and keeps an author-less article) | caught: status of the collection's creates and of the lists after them |
| `favorite-without-lookup` | favouriting inserts without looking for the pair first | caught: the second favourite (`quirks/24`) hits the primary key |
| `pagination-default-limit` | the list default limit is 20, not 3 | caught: `edge/56` lists four articles |
| `password-guard-fixed` | `PUT /api/user` without a password keeps the old hash (the original always hashes and fails with 500) | caught: status and body of the update without a password |
| `pydantic-register-body` | registration reads a Pydantic body model (`username: str`, `email: str`, `password: str`) | caught: FastAPI's 422 `{"detail": [...]}` for numbers, arrays and missing fields |
| `http-exception-detail` | "Article not found" raised as FastAPI's `HTTPException(404, ...)` | caught: body `{"detail": ...}` instead of `{"errors": {"body": [...]}}` |
| `starlette-405` | a known path with another method answered by Starlette's 405 with `Allow` | caught: status and `allow` of the `method-unsupported` probes |
| `redirect-slashes` | a trailing slash answered by Starlette's 307 redirect | caught: status and `location` of `quirks/02` and `edge/42` |
| `case-sensitive-routes` | the Express path matching left out: routes become case-sensitive | caught: `quirks/01`, `quirks/05`, `edge/41` |
| `starlette-cors-middleware` | Starlette's `CORSMiddleware(allow_origins=["*"])` instead of `cors()`'s behaviour | caught: no `access-control-allow-origin` on requests without an `Origin`, 400 on preflights without one |
| `python-slugify` | `slugify` with Python's `str.strip`, `str.lower` and a Unicode-aware `\W` | caught: slugs of non-ASCII titles (`quirks/22`, `edge/22`) |
| `dates-isoformat` | `createdAt` and `updatedAt` written with `datetime.isoformat()` | caught: the timestamp shape (`+00:00` and six fraction digits instead of `.999Z`) |
| `html-404-as-json` | an unknown route with another method answers the JSON 404 | caught: media type and body of the `method-unsupported` probes |
| `json-charset-dropped` | JSON answered as `application/json` without `charset=utf-8` | missed: the judge treats `charset=utf-8` on JSON as no parameter (RFC 8259); a unit test of the port covers it |
| `bcrypt-long-password-error` | a password over 72 bytes passed to the `bcrypt` package as it is (bcrypt 5 raises instead of cutting at 72 bytes as the native Node module does) | missed: no request of the corpus sends a password longer than 72 bytes; a unit test of the port covers it |

- The hosted run (`API proof (hosted)`) gives the same verdict as the local one, and the ledger run from `main` only
  when every item passes.

## Not compared

- Load, latency and concurrency (requests are sent one at a time). Nothing here says FastAPI is faster or better than Express.
- Headers outside the compared list and the judge's default families: `X-Powered-By`, `ETag`, `Date`, `Content-Length`
  and conditional GETs are not compared.
- The JSON key order inside a body (bodies are compared parsed) and the exact timestamp and id values (masked).
- Request bodies over 100 kB, compressed request bodies, and charsets other than UTF-8 and the one Latin-1 request.
- The frontend of the repository and the production static file serving (`NODE_ENV=production`).

## Amendments

<!-- Empty until the port starts. Each change after that: date, what changed, why. Never change a criterion to fit a result. -->

- 20 Dec, amendment 1: the prediction for `json-charset-dropped` was wrong. A local preflight of the planted defects
  on the finished port (Mac, both sides native, `--no-probes --noise-runs 0`) found it: 257 low findings
  "content type parameters are \"(none)\" on fastapi, \"charset=utf-8\" on express". The prediction misread the
  judge: its header comparison keeps the charset parameter (`src/modes/api/compare/headers.ts`), and its own
  conformance table lists `json-charset-dropped` as caught; only one sentence of `docs/trust/comparator-api-headers.md`
  ("`charset=utf-8` on JSON is the same as none") says otherwise. The planted defect table now expects it caught; this
  amendment keeps the original prediction visible. No criterion changed, no request added.
