# Pre-registration: django-to-nestjs

Written before any port file exists and committed on its own. After the port starts, sections above "Amendments" stay
as they are; changes go under "Amendments". Cards: `harness/contrib/pack/1-original.md` and
`harness/contrib/pack/2-prereg.md`.

## Application

- Repository: https://github.com/c4ffein/realworld-django-ninja
- Commit: 33b88f12b9d1b67bf26c330d5d293478fc97d797 (the commit `packs/django-to-fastapi`, `django-to-express`,
  `django-to-axum` and `django-to-go` prove)
- Licence: MIT, `LICENSE` at that commit ("Copyright (c) 2021 RealWorld", "Copyright (c) 2024 c4ffein"), read with the
  GitHub contents API at the pin on 21 Dec 2026
- What it is and who uses it: a RealWorld (Conduit) backend on Django 5.2 with django-ninja and PostgreSQL, the sample
  application the wanted catalogue names for this pair (23 stars, 22 forks on 21 Dec 2026). Its rig, corpus and
  side-effect fixture already run as pinned on hosted runners: the django-to-go branch run 50421048354 built it from
  this commit and judged 470 of 470 items, with 0 of 417 requests differing between two runs of the original.
- Size: 19 routes (`@router.get/post/put/delete` in `apps/`), plus the mail and webhook side effects of the proof
  folder's `django-patches/0001-side-effects.patch` (the patch of `examples/api-django-to-axum`, unchanged)
- Candidates you looked at and why you did not use them:
  - A Django REST framework original (serializers, viewsets, `APIView` error bodies) would test other rules; it needs a
    new rig, corpus and side-effect fixture. A good second application once this one is merged.
  - Other pairs considered first: `rails-to-laravel` on Ruby China (the Go, Axum and Express ports of it each needed a
    long series of hosted runs for jbuilder's fragment cache and a Markdown subset; one fresh porter without a map is
    unlikely to reach a full match in one lane), `express-to-elysia` (same language on both sides), plain PHP to
    Laravel (no permissive plain-PHP original with an API and a rig found). Django to NestJS crosses languages
    (Python to TypeScript), both rigs exist, and the catalogue names its sample.

## Proof kind and setup

- Kind: api (`harness/contrib/pack-api.md`)
- Original: the rig of `examples/api-django-to-go` unchanged in substance (`rwa new proof --from api-django-to-go`):
  built from its pin with the side-effect patch (Python 3.12, the same pinned dependencies), Django's migrations on
  its own PostgreSQL 17 database, served by `runserver`; an SMTP sink and an HTTP sink capture mail and webhooks; a
  reset empties the tables.
- Port: NestJS 11 on Node 22 with its default HTTP platform (`@nestjs/platform-express`), TypeScript compiled by `tsc`
  inside `rig/Dockerfile.new` (two stages, `node:22`); `port/` keeps source only. Its own database in the same
  PostgreSQL, with Django's DDL (the tables Django's migrations and jwt-ninja create) created by the port at start.
- Routing: Nest controllers and decorators (`@Controller`, `@Get`, `@Post` ...). What Django answers outside a view
  (its HTML 404 page for an unknown path, the 405 page with `Allow` for a known path and another method, the 500 page)
  is the port's own exception filter and fallback, not Nest's default JSON `{"statusCode":404,...}`.
- Data layer: node-postgres (`pg`) with hand-written SQL in providers. Not TypeORM or Prisma: the schema belongs to
  Django's migrations, `synchronize` or a Prisma schema would own it instead, and both add conventions (their own
  timestamps, a transaction around a create, the order of a cascade) that Django does not have.
- Request bodies: read as raw bytes and parsed as JSON whatever the content type (django-ninja does), then validated by
  hand with pydantic's and the schemas' messages; not `class-validator` with Nest's `ValidationPipe`, whose 400 body and
  messages are not Ninja's 422.
- Tokens: `jsonwebtoken` (HS256 with the Django `SECRET_KEY`, the payload and the `jwt_ninja_session` row jwt-ninja
  writes); passwords: Node's `crypto.pbkdf2` (Django's `pbkdf2_sha256`, 1,000,000 iterations); mail: `nodemailer`
  over SMTP; webhooks: Node's `fetch`.
- The port is written by a separate agent that sees only the original at its pin (with the fixture patch), the
  dependencies' published sources, a runtime contract (ports, environment, database, sinks) and this file's setup
  section. It does not see this repository, the other ports of this original, any capture or any judge output.
- Runner: a hosted GitHub ubuntu runner (workflow "API proof (hosted)"); the proof does not run on a maintainer's
  machine.

## What will be compared

The corpus of `examples/api-django-to-go`, imported and not copied: the RealWorld Bruno collection (read at run time
from its pinned commit) and the 9 `fx-*` side-effect requests of `examples/api-django-to-fastapi` through
`examples/adapters/config-requests`, the generated probes, the six logical tables (users, articles, comments, follows,
favorites, tags), the named checks `sessions` and `users_without_session`, the mail and webhook sinks, and the access
matrix with isolated write trials. Headers: the judge's default list since #502 (every header a client acts on), plus
the names that config lists.

| Id | Request or state | How it is reached | Why it matters |
|---|---|---|---|
| R1 | Register, login, current user, update user | Bruno `auth/*`, `fx-register-*` | pydantic's messages and validator order, email normalisation, PBKDF2 hashes, a new token and session row per call, 200 (not Nest's default 201) for a login |
| R2 | Articles: create, read, update, delete, list, feed, pagination | Bruno `articles/*`, `feed/*`, `pagination/*` | slugs recomputed on every save with a random suffix when taken, sorted `tagList`, ordering, `limit` and `offset` with Django's slice rules, counts as numbers (node-postgres returns `count(*)` as a string) |
| R3 | Favorites, follows, profiles | Bruno `favorites/*`, `profiles/*`, `fx-dave-follows-*` | the reversed follower table, counts, 403 on self-follow, 409 with a `null` body |
| R4 | Comments, soft delete | Bruno `comments/*`, `fx-dave-comments`, `fx-dave-deletes-comment` | a deleted comment keeps its row; the article author or the comment author may delete |
| R5 | Errors: signed out, bad token, wrong method, unknown route, invalid and missing bodies | Bruno `errors-*`, probes `auth-*`, `body-*`, `field-*`, `media-type-unsupported`, `method-unsupported`, `unknown-route`, `pagination` | Django's HTML 404, 405 and 500 pages, Ninja's 400 and 422 JSON, the 401 for a missing token, the 500 for a bad one; Nest's own JSON 404 and its guards' 401/403 are the usual mistakes |
| R6 | Response headers | every response | the security headers and `Vary: origin` of the middleware on every answer (Nest's error pages included), `Vary: Cookie` on the article list, `Allow` on 405, `text/html; charset=utf-8` on 204 |
| R7 | Side effects | the SMTP and HTTP sinks | the same mails (follow, comment by someone else) and webhook calls (new article) with the same content |
| R8 | Database and access matrix | six logical tables, two named checks; GET endpoints by anonymous, a second user and as written | rows written, soft deletes, sessions, no door opened |

## Pass criteria

- Every item of the report passes with the project's default thresholds (`failOn: any`), with the comparison options
  of the django-to-go config (its header list, normalisation and sink settings) unchanged; no waiver.
- The noise floor (one extra run of the original) is measured and reported as it is.
- At least 12 planted defects with the shared runner (`scripts/api-proof/mutants.mjs`), each caught or missed with a
  reason. Written now, with the result predicted before any run; most are mistakes a NestJS port makes by keeping a
  NestJS, Express or node-postgres default:

| Defect | What it plants | Predicted |
|---|---|---|
| `nest-404-json` | an unknown path answered by Nest's default `NotFoundException` JSON (`{"message":"Cannot GET ...","error":"Not Found","statusCode":404}`) instead of Django's HTML 404 page | caught (`unknown-route` probe: body and content type) |
| `nest-405-as-404` | a known path with another method falls through to the 404 instead of Django's 405 page with `Allow` | caught (`method-unsupported` probes) |
| `post-201-default` | the login route keeps Nest's default 201 for `@Post` instead of Django's 200 | caught (Bruno `auth/login`) |
| `validation-pipe-400` | an invalid body answered with Nest's `BadRequestException` shape (400, `{"message":[...],"error":"Bad Request"}`) instead of Ninja's 422 `{"errors":{...}}` | caught (`field-*` probes) |
| `json-only-content-type` | the body is parsed only when `Content-Type` is `application/json` (Express's `json()` parser), so another content type reads as an empty body | caught (`body-wrong-content-type`, `media-type-unsupported` probes) |
| `guard-401-on-bad-token` | a bad token on a required route answers 401 JSON (a guard's `UnauthorizedException`) instead of Django's HTML 500 page | caught (`auth-garbage` probes) |
| `guard-401-on-optional` | a bad token on a `pass_even` route answers 401 instead of reading the request as anonymous | caught (`auth-garbage` probes on GET routes with a token) |
| `count-as-string` | `favoritesCount` sent as node-postgres returns `count(*)`, a string (`"1"`), instead of a number | caught (Bruno `favorites/*`, `articles/*` bodies) |
| `tag-list-undefined` | an article with no tags leaves `tagList` undefined, so the key is dropped from the JSON, instead of `[]` | caught (`field-missing` probe of `tagList` on POST /api/articles) |
| `follow-direction-reversed` | the follow row is written with the follower in `from_user_id` | caught (follows table, feed) |
| `pbkdf2-600000` | passwords hashed with 600,000 iterations instead of 1,000,000 | caught (users table compares the hasher and iteration count) |
| `session-not-stored` | a token is issued without its `jwt_ninja_session` row | caught (named check `sessions`, later requests with the token) |
| `comment-hard-delete` | a deleted comment is removed from the table instead of stamped | caught (comments table, `softDelete`) |
| `vary-cookie-dropped` | the article list answers without `Vary: Cookie` | caught (headers of GET /api/articles) |
| `headers-only-on-routes` | the security headers and `Vary: origin` set in an interceptor, which Nest runs only for matched routes, so the 404 page has none | caught (`unknown-route` probe, headers) |
| `mail-to-own-comment` | the article author is mailed about their own comment | caught (mail sink) |
| `webhook-not-awaited` | the new-article webhook is sent without `await` (after the answer) | missed: the HTTP sink waits `settleMs` (150 ms) after each request and a local POST arrives well inside it, so the same call is captured on both sides |
| `iso-always-millis` | a time is always written with three fraction digits (`Date.toISOString()`), also when its microsecond is 0 (Django then writes none) | missed: about one timestamp in a million falls on a whole second |
| `byte-length-username` | `max_length` of the username counted in UTF-8 bytes (`Buffer.byteLength`) instead of characters | missed: no request sends a username of 31 to 60 characters with non-ASCII letters, so bytes and characters agree |
| `etag-on` | Express's default `ETag` left on for every answer | missed: `ETag` is not a compared header (src/modes/api/compare/headers.ts, `NOT_BEHAVIOUR`) and no request is conditional |

- A hosted run on a GitHub runner, and the ledger run from `main` only when every item passes.

## Not compared

- The Django admin, `/docs`, `/openapi.json` and the `/auth/*` session endpoints of jwt-ninja: not in the corpus; the
  port does not serve them.
- CORS requests with an `Origin` and preflights: the corpus sends none.
- Headers the judge leaves out by design (`Date`, `Server`, `X-Powered-By`, `ETag`, `Content-Length`, `Connection`).
- Load, latency, memory, start time; concurrent requests (the corpus is sequential).
- Methods other than GET in the access matrix (the shared config's setting).
- The original on another database: PostgreSQL only.

## Amendments

<!-- Empty until the port starts. Each change after that: date, what changed, why. Never change a criterion to fit a result. -->

- 22 Dec 2026: no criterion changed. The first port (commit 4b5ba776, run 50850566639, 470 of 470) did not have the
  setup registered above: it used NestJS only to boot and routed every request itself. It was not taken further; the
  porter restructured it to controllers, Nest middleware, guards and an exception filter (PORT-LOG entries 2 to 4),
  and only that port is reported.
- 22 Dec 2026: the 20 planted defects keep their ids and predictions. Three are planted where the restructured port
  would make the mistake: `headers-only-on-routes` writes the exception filter's answers without the middleware
  response phase (an interceptor never sees those answers); `guard-401-on-bad-token` and `guard-401-on-optional` turn
  the token error into the 401 a guard answers; `etag-on` removes `disable('etag')` (the port writes with `res.end`,
  so Express adds no ETag either way; the predicted miss stays).
- 22 Dec 2026, after the defect run 50988353228: `count-as-string` stays as registered and is recorded as missed (its
  patch changed nothing, the port parses int8 globally). One defect added, not replacing it:
  `count-as-string-replanted`, which sends the count as a string, predicted caught.
