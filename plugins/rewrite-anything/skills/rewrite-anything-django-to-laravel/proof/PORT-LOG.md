# Port log: django-to-laravel

Written while porting. Each entry: what happened, the evidence, what was done. Every build and run below is a hosted
GitHub run named by its id. No PHP, Composer or Docker ran on a maintainer's machine: the Mac was at its disk floor,
and the lane's rule keeps PHP off it.

## What I read

- The original at its pin with the fixture patch: `config/urls.py` (NinjaAPI and its exception handlers),
  `config/settings.py` (`MIDDLEWARE`), `helpers/` (`jwt_utils.py`, `exceptions.py`, `effects.py`, `empty.py`),
  `apps/*/api.py`, `apps/*/schemas.py`, `apps/*/models.py`.
- jwtninja 1.1.0 from its sdist: `cryptography.py` (`create_jwt_token`, `decode_jwt`), `types.py`, `models.py`,
  `settings.py`.
- The proven ports of the same original, for the order of checks and the pydantic decisions:
  `examples/api-django-to-go/port/src` and `packs/django-to-go` (all mappings, PORT-LOG, DEFECTS).
- The Laravel side: the proof folders `examples/api-codeigniter-to-laravel`, `api-symfony-to-laravel` and
  `api-nextjs-to-laravel` (composer files, Dockerfiles, `bootstrap/app.php`), and their packs' routing and header rules.
- Framework sources at the locked tags: Laravel v13.48.0 `Routing/Matching/UriValidator.php`,
  `Foundation/Configuration/Middleware.php` (`use`, `getGlobalMiddleware`), `Foundation/resources/server.php`,
  `Mail/MailManager.php` (`createSmtpTransport`), `Database/Query/Builder.php` (`offset`, `limit`); Symfony
  http-foundation v7.4.27 `Response.php` (`prepare`) and `ResponseHeaderBag.php`.

## Log

1. **Routes per Django pattern, not per method.** Laravel's router matches method and path together; Django resolves
   the path first. `Route::get('/api/articles/{slug}')` beside `Route::get('/api/articles/feed')` takes
   `DELETE /api/articles/feed` to the `{slug}` route, where Django answers the feed pattern's 405. The port registers
   `Route::any` for each of the 12 Django patterns, in Django's order, and its closure dispatches the method to the
   view or writes ninja's 405 page with `Allow`. Rules `routing.01`.
2. **Django's 404 for a trailing slash.** `UriValidator::matches` does `rtrim($request->getPathInfo(), '/')`, so
   `/api/tags/` matches `/api/tags`. Django has no `CommonMiddleware`, so the slash is a 404. The global middleware
   answers the 404 page for a decoded path that ends in `/`. Rule `routing.02`.
3. **One global middleware, Laravel's defaults off.** `Middleware::use([...])` replaces the default global stack
   (`getGlobalMiddleware`: `TrimStrings`, `ConvertEmptyStringsToNull`, `HandleCors`, `ValidatePostSize` and others).
   The one middleware sets the four security headers when absent, adds `origin` to `Vary`, and sends
   `Access-Control-Allow-Origin: *` for an `Origin`. Rules `headers.01`, `headers.03`.
4. **Symfony's answers after the view.** `ResponseHeaderBag` adds `Cache-Control: no-cache, private` to every answer
   without one. `Response::prepare` removes `Content-Type` from a 204. Django sends no `Cache-Control` and keeps
   `text/html; charset=utf-8` on its 204. The middleware removes the first and puts the second back. Rules
   `headers.02`, `routing.05`.
5. **Errors as Django pages.** One `withExceptions()->render()` callback handles every exception.
   `HttpResponseException` answers its own response (the 401, 403, 404 and 422 bodies of the views).
   `NotFoundHttpException` answers Django's 404 page. Any other `Throwable` answers Django's 500 page. Rules
   `routing.02` to `routing.04`.
6. **The body as bytes.** `$request->getContent()`, then `json_decode` to `stdClass`, so `{}` and `[]` stay apart.
   `input()` and `json()` are not used. Rules `ninja.01` to `ninja.07`.
7. **Eloquent on Django's tables.** Every model sets `$table`, `$timestamps = false` and
   `$dateFormat = 'Y-m-d H:i:s.uP'`. The schema is Django's DDL, run by an artisan command at start. The follower
   pivot is declared on the followed user. The comment manager is a global scope. Article deletion uses `DB::table`
   for the comments, so soft-deleted ones go too. The window rules are written out because the query builder clamps
   (`offset` uses `max(0, ...)`, `limit` ignores a negative). Rules `data.01` to `data.10`.
8. **No local Composer: the lock reused.** `composer.lock` is the one of `examples/api-codeigniter-to-laravel`
   (Laravel v13.48.0, Symfony 7.4.27). The `require` block is reduced to `laravel/framework` and `laravel/tinker`, and
   the `content-hash` is recomputed. I checked my computation of Composer's hash against the codeigniter lock first.
   The first hosted build (run 50986938332, port commit 797a28d6) installed from it; its log has no Composer warning about the lock. Rules
   `build.01`, `build.02`.
9. **First judged run, the fast loop: 219 of 219** (run 50986938332, `--no-probes --noise-runs 0`). Checked by hand
   that it compared something: 166 requests per side with the same statuses on both sides (59 x 200, 37 x 201,
   20 x 422, 15 x 204, 14 x 404, 13 x 401, 5 x 403, 3 x 409). The Laravel answers carry the security headers and
   `vary: origin`. Rules `auth.01` to `auth.04`, `effects.01` to `effects.04`, `build.03`.
10. **The full run: 470 of 470, noise floor 0 of 417** (run 50990652842, port commit 797a28d6, `fail_on: any`): 166
    requests and 251 generated probes per side, 6 tables with the named checks, 46 access-matrix rows, no waiver. No
    finding had to be fixed. The order of checks came from the Go port and the original's schemas. The Laravel traps
    came from the sources read in entries 1 to 4 and 7. After the rebase on `main`, run 51055338585 (judge and port
    commit 81eb3de3; the port changed only in two comments) gave the same: 470 of 470, noise floor 0 of 417. Its
    report is the one in `results/`.
11. **Planted defects: 18 of 24 caught, as predicted** (runs 50990932714 and 51011622823, port commit 4973f4e1).
    The pre-registration lists 24 defects. That is more than one hosted job can run: each one is a Docker rebuild of
    the port (with `pdo_pgsql` and `intl` compiled) plus a full run, about 16 minutes. The first run stopped at the
    workflow's 340-minute limit after 20 defects. A second run of the last 8 with `--only`, started while the first
    was still going, covered the other 4. Next time: cache the PHP extension layer, or split the table from the start.
    The runner and the workflow were left as they are. Rule: none (DEFECTS.md).

## Turned into rules

- `routing.01`: from entry 1; `routing.02`: from entries 2 and 5; `routing.03`, `routing.04`: from entry 5;
  `routing.05`: from entry 4
- `headers.01`, `headers.03`: from entry 3; `headers.02`: from entry 4; `headers.04`: from entry 10 (the 14 list
  answers with `Vary: Cookie`)
- `ninja.01` to `ninja.07`: from entry 6
- `data.01` to `data.10`: from entry 7
- `build.01`, `build.02`: from entry 8; `build.03`, `auth.*`, `effects.*`: from entries 9 and 10 (each held on the
  first judged runs; the requests and planted defects that show each one are named in its row)

## Not turned into rules

- Entries 9 and 10 are results, not rules. Entry 11 is about the hosted runs, not the port.
