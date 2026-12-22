# Example: RealWorld (Conduit), Django Ninja to Laravel

A Laravel 13 port (PHP 8.4, Eloquent on PostgreSQL) of the Django Ninja RealWorld backend
[c4ffein/realworld-django-ninja](https://github.com/c4ffein/realworld-django-ninja) (MIT, commit `33b88f1`, with the
proof folder's mail and webhook fixture), proven by `rwa prove api` **in this repository's CI on a GitHub-hosted
ubuntu runner**.

| old | new | items passing | findings (high / medium / low) | noise floor |
|---|---|---|---|---|
| Django 5.2 + django-ninja 1.4 + PostgreSQL (Python 3.12) | Laravel 13.48 + Eloquent + PostgreSQL (PHP 8.4, `php -S` with Laravel's `server.php`), same schema | 470 of 470 (verdict `pass`) | 0 / 0 / 0, no waiver | 0 of 417 requests differ between two runs of the original |

Ledger run [51064265319](https://github.com/farisbasha/rewrite-anything/actions/runs/51064265319) from `main` (judge
and port commit faa36a04; PHP 8.4.29, Laravel 13.48.0; entry `django-to-laravel/2026-12-22-51064265319` on the
`proofs` branch). The branch runs before it, 50990652842 and 51055338585, gave the same. The report is [results/proof-report.v0.json](results/proof-report.v0.json), the board
[results/report.html](results/report.html), the agent file `results/findings.json`. Pre-registration, port log and
planted defects: [packs/django-to-laravel/proof](../../packs/django-to-laravel/proof).

## What is compared

The corpus of the other ports of this original, imported and not copied: the RealWorld conformance collection (Bruno,
read at run time from its pinned commit) and the 9 `fx-*` side-effect requests of `examples/api-django-to-fastapi`
through `examples/adapters/config-requests` (166 requests), plus 251 generated probes. Also compared: six logical tables and the named checks (`sessions`,
`users_without_session`), the mail and webhook sinks, and an access matrix of 46 rows by three roles. Every header a
client acts on is compared (the judge's default list).

## How the port was made

- **Router: Laravel's, used only to match.** Django resolves the decoded path to one URL pattern, and its view then
  answers 405. Laravel matches method and path together, so `Route::get('/api/articles/{slug}')` would take
  `DELETE /api/articles/feed`. Each Django pattern is one `Route::any` that dispatches the method itself
  (`port/app/Django/Urls.php`, `routing.01`). One exception callback answers Django's 404, 405 and 500 pages instead of
  Laravel's JSON errors. A trailing slash is a 404, as in Django, not `rtrim`med away (`routing.02`).
- **One global middleware** (`port/app/Django/DjangoMiddleware.php`) replaces Laravel's default stack. It carries
  Django's security headers, django-cors-headers' `Vary: origin` and `*`, removes Symfony's default `Cache-Control`
  and keeps `Content-Type` on a 204 (`headers.*`).
- **Eloquent on Django's tables**: no timestamps, microsecond dates, the follower pivot declared on the followed user,
  the comment manager as a global scope, and the original's slice, transaction and collector rules written out
  (`port/app/Models`, `data.*`).
- **pydantic in PHP**: the body read with `getContent()` and `json_decode` to objects whatever the content type. Each
  schema's validator order and pydantic's messages are written out, lengths are counted in characters, and the
  `errors` object is ordered (`port/app/Ninja`, `ninja.*`).
- **Auth**: Django's `pbkdf2_sha256` with `hash_pbkdf2`, jwt-ninja's session row per token, and HS256 tokens with
  `hash_hmac`. `TokenAuth`'s 401, 500 and anonymous outcomes are kept; Laravel's guards are not used
  (`port/app/Auth`, `auth.*`).
- **Side effects**: `Mail::raw` on the SMTP mailer without STARTTLS, and `Http::post()->throw()`, both inside the
  request after the write (`port/app/Support/Effects.php`, `effects.*`).
- **Build**: `composer install` from the committed lock, `php -l` on every file and `php artisan route:list` at build
  time (`rig/Dockerfile.new`, `build.*`).

The first judged run matched. So did the full run with probes and the noise floor (PORT-LOG entries 9 and 10).

## Can the proof fail? Planted defects

Hosted runs [50990932714](https://github.com/farisbasha/rewrite-anything/actions/runs/50990932714) and
[51011622823](https://github.com/farisbasha/rewrite-anything/actions/runs/51011622823), from the workflow "API seeded
defects (hosted)" with `--noise-runs 0` per defect and probes on. Each ran the unmodified port first (no finding),
then one planted defect at a time from [rig/mutants.json](rig/mutants.json). The first run reached the workflow's
time limit after 20 of the 24 defects. The second ran the last 8. **18 of 24 caught**, every result as the
pre-registration predicted. Caught:

- Laravel's JSON 404, method-first routes and `HEAD` in `Allow`
- Laravel's default middleware, and `input()` for the body
- Symfony's `Cache-Control`, and the 204 without `Content-Type`
- bcrypt, whole-second Eloquent dates and Carbon's JSON times
- the query builder's clamped window
- JWT 401s, a reversed follow, a missing session row and a hard delete
- a dropped `Vary: Cookie`, and a mail to the author of their own comment

Missed, with the reason written before the run: `Str::slug`, a trailing slash, an unchecked webhook, byte lengths, a
timestamp on a whole second and CORS with an `Origin`. No request of the corpus reaches them. Table:
[packs/django-to-laravel/proof/DEFECTS.md](../../packs/django-to-laravel/proof/DEFECTS.md). Results:
`results/mutants.json` (second run) and `results/mutants-50990932714-log.txt` (first run).

## Reproduce

In CI: Actions tab, workflow "API proof (hosted)", `pair` = `api-django-to-laravel`. For the planted defects use
"API seeded defects (hosted)" with `pair` = `api-django-to-laravel`. Locally, with Docker (bash 4: run it on Linux):

```bash
npm ci && npm run build
scripts/api-proof/run.sh examples/api-django-to-laravel out
```

Containers, network and images are named `rwa-dl-*`; the host ports are 18361 (original) and 18362 (port).

## Limits

One application, JSON only, PostgreSQL on both sides, sequential requests, no load. Not compared: the Django admin,
`/docs`, `/openapi.json`, the `/auth/*` session endpoints, CORS requests with an `Origin`. Not reached by the corpus:
favoriting an article twice, paths with a trailing slash, non-ASCII titles, long non-ASCII usernames, a timestamp on a whole second, a webhook
that fails. Nothing here says Laravel is faster or better than Django.

The waiver `corpus-cascade-both-sides` in the config comes with the corpus of the other ports of this original; no
waiver was applied in the run. The Laravel port is MIT licensed like the original (`port/LICENSE-original`).
