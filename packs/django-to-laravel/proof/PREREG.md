# Pre-registration: django-to-laravel

Written before any port file exists and committed on its own. After the port starts, sections above "Amendments" stay
as they are; changes go under "Amendments". Cards: `harness/contrib/pack/1-original.md` and
`harness/contrib/pack/2-prereg.md`.

## Application

- Repository: https://github.com/c4ffein/realworld-django-ninja
- Commit: 33b88f12b9d1b67bf26c330d5d293478fc97d797 (the commit `packs/django-to-fastapi`, `django-to-express`,
  `django-to-axum` and `django-to-go` prove)
- Licence: MIT, `LICENSE` at that commit ("Copyright (c) 2021 RealWorld", "Copyright (c) 2024 c4ffein"), read in a
  clone at the pin on 22 Dec 2026
- What it is and who uses it: a RealWorld (Conduit) backend on Django 5.2 with django-ninja and PostgreSQL, the sample
  application the wanted catalogue names for this pair (23 stars, 22 forks on 22 Dec 2026). Its rig, corpus and
  side-effect fixture already run as pinned on hosted runners: the django-to-go ledger run 50449778511 built it from
  this commit and judged 470 of 470 items, with no request differing between two runs of the original.
- Size: 19 routes (`@router.get/post/put/delete` in `apps/`), plus the mail and webhook side effects of the proof
  folder's `django-patches/0001-side-effects.patch` (the patch of `examples/api-django-to-axum`, unchanged)
- Candidates you looked at and why you did not use them:
  - A Django REST framework original (serializers, viewsets, `APIView` error bodies) would test other rules; it needs a
    new rig, corpus and side-effect fixture. A good second application once this one is merged.
  - Other pairs considered first, in the lane's order: this one is first; `symfony-to-nextjs`, `laravel-to-fastapi`,
    `nestjs-to-axum` and `rails-to-laravel` stay for later lanes. Django to Laravel crosses languages (Python to PHP),
    both frameworks are "batteries included" (ORM, migrations, auth, mail), and the original's rig is proven.

## Proof kind and setup

- Kind: api (`harness/contrib/pack-api.md`)
- Original: the rig of `examples/api-django-to-go` unchanged in substance (`rwa new proof --from api-django-to-go`):
  built from its pin with the side-effect patch (Python 3.12, the same pinned dependencies), Django's migrations on
  its own PostgreSQL 17 database, served by `runserver`; an SMTP sink and an HTTP sink capture mail and webhooks; a
  reset empties the tables.
- Port: Laravel 13 on PHP 8.4 (`php:8.4-cli` with `pdo_pgsql` and `intl`), the dependencies from a committed
  `composer.lock` installed by `composer install` inside `rig/Dockerfile.new`; `port/` keeps source only. Served by
  PHP's built-in server through Laravel's own `server.php`. Its own database in the same PostgreSQL, with Django's DDL
  (the tables Django's migrations and jwt-ninja create) created by an artisan command of the port at start, not by
  `migrate` (which adds a `migrations` table).
- Routing: Laravel's router, one `Route::any()` per Django URL pattern in Django's order (`config/urls.py` and the three
  app routers), the method dispatched in the controller. Why, read in Laravel 13.48 and Symfony 7.4 before this was
  written: Laravel picks a route by method first (`RouteCollection::match`), so `PUT /api/articles/feed` would reach
  the `{slug}` route where Django resolves the feed pattern and answers 405; its 405 lists `HEAD` with every `GET`
  route; `UriValidator::matches` trims a trailing slash (`rtrim($request->getPathInfo(), '/')`), so `/api/tags/` would
  answer where Django answers 404. Django's HTML 404, 405 and 500 pages are the port's own exception rendering
  (`withExceptions`), not Laravel's error views or its `{"message": ...}` JSON for `Accept: application/json`.
- Middleware: Laravel's default global stack (`TrimStrings`, `ConvertEmptyStringsToNull`, `HandleCors`,
  `ValidatePostSize` ...) and the `web` group (session, cookies, CSRF) replaced by one middleware with the response
  half of Django's `MIDDLEWARE`; Symfony's header bag adds `Cache-Control: no-cache, private` to every response
  (`ResponseHeaderBag::__construct`) and `Response::prepare()` drops `Content-Type` from a 204 (Symfony 7.4.27
  `Response.php`, the `isEmpty()` branch), where Django sends none and `text/html; charset=utf-8`.
- Data layer: Eloquent models on Django's table names, `$timestamps = false` (Django's columns are `created` and
  `updated`, set by the model), `$dateFormat` with microseconds (Laravel's default `Y-m-d H:i:s` writes whole seconds
  and cannot read PostgreSQL's fractional `timestamptz` back), `belongsToMany` for the three many-to-many tables with
  Django's pivot column names, and the query builder where the original's ORM call is an annotation (`Count`,
  `Exists`). Transactions only where the original has `transaction.atomic()` or Django's delete collector.
- Request bodies: `$request->getContent()` parsed with `json_decode` into objects (not associative arrays, so `{}` and
  `[]` stay apart) whatever the content type (django-ninja does), then validated by hand with pydantic's and the
  schemas' messages; not `$request->input()` (JSON only with a JSON content type), not a `FormRequest` or Laravel's
  validator (other messages, 422 with `{"message", "errors"}`).
- Tokens: HS256 written with `hash_hmac` (the Django `SECRET_KEY`, the payload and the `jwt_ninja_session` row
  jwt-ninja 1.1.0 writes, read in its sdist); passwords: a hasher with `hash_pbkdf2` (Django's `pbkdf2_sha256`,
  1,000,000 iterations), not Laravel's bcrypt `Hash`; mail: Laravel's `Mail` over the `smtp` mailer; webhooks:
  Laravel's `Http` client with `throw()`. No package beyond the Laravel skeleton's.
- Runner: a hosted GitHub ubuntu runner (workflow "API proof (hosted)"); nothing PHP runs on a maintainer's machine.

## What will be compared

The corpus of `examples/api-django-to-go`, imported and not copied: the RealWorld Bruno collection (read at run time
from its pinned commit) and the 9 `fx-*` side-effect requests of `examples/api-django-to-fastapi` through
`examples/adapters/config-requests`, the generated probes, the six logical tables (users, articles, comments, follows,
favorites, tags), the named checks `sessions` and `users_without_session`, the mail and webhook sinks, and the access
matrix with isolated write trials. Headers: the judge's default list since #502 (every header a client acts on), plus
the names that config lists.

| Id | Request or state | How it is reached | Why it matters |
|---|---|---|---|
| R1 | Register, login, current user, update user | Bruno `auth/*`, `fx-register-*` | pydantic's messages and validator order, email normalisation, PBKDF2 hashes (not bcrypt), a new token and session row per call |
| R2 | Articles: create, read, update, delete, list, feed, pagination | Bruno `articles/*`, `feed/*`, `pagination/*` | slugs recomputed on every save with a random suffix when taken (Django's `slugify`, not `Str::slug`), sorted `tagList`, ordering, `limit` and `offset` with Django's slice rules (the query builder clamps a negative offset and drops a negative limit) |
| R3 | Favorites, follows, profiles | Bruno `favorites/*`, `profiles/*`, `fx-dave-follows-*` | the reversed follower table, counts, 403 on self-follow, 409 with a `null` body |
| R4 | Comments, soft delete | Bruno `comments/*`, `fx-dave-comments`, `fx-dave-deletes-comment` | a deleted comment keeps its row; the article author or the comment author may delete |
| R5 | Errors: signed out, bad token, wrong method, unknown route, invalid and missing bodies | Bruno `errors-*`, probes `auth-*`, `body-*`, `field-*`, `media-type-unsupported`, `method-unsupported`, `unknown-route`, `pagination` | Django's HTML 404, 405 and 500 pages, Ninja's 400 and 422 JSON, the 401 for a missing token, the 500 for a bad one; Laravel's own error pages and JSON, and its middleware that turns `""` into `null`, are the usual mistakes |
| R6 | Response headers | every response | the security headers and `Vary: origin` of the middleware on every answer (the 404, 405 and 500 pages included), no `Cache-Control`, `Vary: Cookie` on the article list, `Allow` on 405, `text/html; charset=utf-8` on 204 |
| R7 | Side effects | the SMTP and HTTP sinks | the same mails (follow, comment by someone else) and webhook calls (new article) with the same content |
| R8 | Database and access matrix | six logical tables, two named checks; GET endpoints by anonymous, a second user and as written | rows written, soft deletes, sessions, no door opened |

## Pass criteria

- Every item of the report passes with the project's default thresholds (`failOn: any`), with the comparison options
  of the django-to-go config (its header list, normalisation and sink settings) unchanged; no waiver.
- The noise floor (one extra run of the original) is measured and reported as it is.
- At least 12 planted defects with the shared runner (`scripts/api-proof/mutants.mjs`), each caught or missed with a
  reason. Written now, with the result predicted before any run; most are mistakes a Laravel port makes by keeping a
  Laravel, Symfony or Eloquent default:

| Defect | What it plants | Predicted |
|---|---|---|
| `laravel-404-json` | an unknown path rendered by Laravel's own exception handler, which answers `{"message": "Not Found"}` to a request that accepts JSON, instead of Django's HTML 404 page | caught (`unknown-route` probe: body and content type) |
| `method-first-routes` | routes registered per method (`Route::get`, `Route::put`, `Route::delete`), so `DELETE /api/articles/feed` reaches the `{slug}` route instead of Django's 405 | caught (`method-unsupported` probe on `GET /api/articles/feed`) |
| `allow-with-head` | the 405 page lists the methods Laravel's `MethodNotAllowedHttpException` names, `HEAD` included with every `GET` | caught (`method-unsupported` probes: `Allow` is compared as a set) |
| `laravel-middleware-defaults` | Laravel's default global middleware back (`TrimStrings`, `ConvertEmptyStringsToNull`) and the body read through `$request->json()`, so `""` arrives as `null` | caught (`field-empty-string` probes: `can't be blank` becomes another message) |
| `input-json-content-type` | the body read with `$request->input()`, which reads JSON only when the content type says JSON | caught (`body-no-content-type`, `media-type-unsupported` probes) |
| `cache-control-default` | Symfony's `Cache-Control: no-cache, private` left on every response | caught (every response: `Cache-Control` is compared) |
| `no-content-type-204` | the 204 of a delete sent as Symfony prepares it, without `Content-Type` | caught (Bruno article and comment deletes: Django sends `text/html; charset=utf-8`) |
| `bcrypt-hasher` | passwords hashed with Laravel's `Hash::make` (bcrypt) instead of `pbkdf2_sha256` | caught (users table compares the hasher and iteration count) |
| `eloquent-second-dates` | the models keep Laravel's default `$dateFormat` (`Y-m-d H:i:s`), so `created` and `updated` are written in whole seconds | caught (every `createdAt`: Django writes milliseconds, the judge keeps a timestamp's shape) |
| `carbon-json-dates` | times written by Carbon's default JSON form (six fraction digits) instead of Django's milliseconds | caught (the judge keeps a timestamp's shape) |
| `query-builder-window` | `limit` and `offset` passed to the query builder as they are: it clamps a negative offset to 0 and ignores a negative limit, where Django's slice raises (500) | caught (`pagination` probes `limit=-1`, `offset=-1`) |
| `jwt-error-required-401` | a bad token on a required route answers the 401 JSON instead of Django's HTML 500 page | caught (`auth-garbage` probes) |
| `jwt-error-optional-401` | a bad token on a `pass_even` route answers 401 instead of reading the request as anonymous | caught (`auth-garbage` probes on GET routes with a token) |
| `follow-direction-reversed` | the follow row is written with the follower in `from_user_id` | caught (follows table, feed) |
| `session-not-stored` | a token is issued without its `jwt_ninja_session` row | caught (named check `sessions`, later requests with the token) |
| `comment-hard-delete` | a deleted comment is removed from the table instead of stamped | caught (comments table, `softDelete`) |
| `vary-cookie-dropped` | the article list answers without `Vary: Cookie` | caught (headers of GET /api/articles) |
| `mail-to-own-comment` | the article author is mailed about their own comment | caught (mail sink) |
| `str-slug` | slugs made with Laravel's `Str::slug` instead of Django's `slugify` (they differ on `_`, `@`, `'` and some non-ASCII letters) | missed: every title of the corpus is ASCII letters, digits and spaces (`Test Article r1`), where both give the same slug |
| `trailing-slash-matches` | no guard for a trailing slash, so Laravel's matcher answers `/api/tags/` like `/api/tags` | missed: no request of the corpus or the probes ends in a slash |
| `webhook-no-throw` | the webhook's answer is not checked (`Http::post` without `throw()`), so a failing hook no longer fails the request | missed: the HTTP sink always answers 200 |
| `byte-length-username` | `max_length` of the username counted with `strlen()` (bytes) instead of `mb_strlen()` | missed: no request sends a username of 31 to 60 characters with non-ASCII letters, so bytes and characters agree |
| `iso-always-millis` | a time is always written with three fraction digits, also when its microsecond is 0 (Django then writes none) | missed: about one timestamp in a million falls on a whole second |
| `cors-origin-not-echoed` | `Access-Control-Allow-Origin: *` is not sent for a request with an `Origin` | missed: no request of the corpus sends `Origin` |

- A hosted run on a GitHub runner, and the ledger run from `main` only when every item passes.

## Not compared

- The Django admin, `/docs`, `/openapi.json` and the `/auth/*` session endpoints of jwt-ninja: not in the corpus; the
  port does not serve them.
- CORS requests with an `Origin` and preflights: the corpus sends none.
- Headers the judge leaves out by design (`Date`, `Server`, `X-Powered-By`, `Content-Length`, `Connection`).
- Paths with a trailing slash, `HEAD` and `OPTIONS` requests: the corpus sends none (the port answers them as Django
  does, read in the source, not proven).
- Load, latency, memory, start time; concurrent requests (the corpus is sequential).
- Methods other than GET in the access matrix (the shared config's setting).
- The original on another database: PostgreSQL only.

## Amendments

<!-- Empty until the port starts. Each change after that: date, what changed, why. Never change a criterion to fit a result. -->
