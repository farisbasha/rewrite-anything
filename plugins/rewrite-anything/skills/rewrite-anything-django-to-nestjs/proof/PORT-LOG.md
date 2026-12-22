# Port log: django-to-nestjs

Written while porting. Each entry: what happened, the evidence, what was done. Every build and run below is a hosted
GitHub run named by its id; nothing was built or judged on a maintainer's machine (the Mac was at its disk floor).
Locally only `tsc --noEmit` ran, in the porter's folder.

## What I read

- The porter (a separate agent, as PREREG.md says) read only: the original at its pin with the fixture patch
  (`config/urls.py`, `config/settings.py`, `helpers/`, `apps/*/api.py`, `schemas.py`, `models.py`, the migrations), the
  published sources of Django 5.2.1, django-ninja 1.4.1, jwtninja 1.1.0 and django-cors-headers 4.3.1, a runtime
  contract (ports, environment, database, sinks, what is compared) and the setup section of PREREG.md. Not this
  repository, not the other ports of this original, no capture and no judge output. Its decisions, one line each, are
  the porter's notes summarised in entries 1 and 4.
- For the NestJS side: NestJS 11.2.14 `@nestjs/core` (router, middleware module, `APP_GUARD`, `APP_FILTER`),
  `@nestjs/platform-express` 11.2.14 (`ExpressAdapter`, `reply`), Express 5.2.1 (`lib/application.js`, router
  settings), node-postgres 8.23 (type parsers).
- The lane, after the port: `examples/api-django-to-go` (the rig and config this proof imports unchanged in substance),
  `harness/contrib/pack/*.md`, `docs/proof-ledger.md`, the planted-defect runner `scripts/api-proof/mutants.mjs`.

## Log

1. **The first port** (commit 4b5ba776, written by the porter in isolation). Behaviour came from the original's
   source and the deps: Django's middleware order replayed by hand, ninja's exception handlers, pydantic's messages
   and validator order, Python JSON rules (`core/pyjson.ts`), email-validator 2.1.1's normalisation, the CPython set
   order of many-to-many inserts, `QuerySet.__getitem__` slicing (negative values are the 500 page), the slug suffix of
   `Article.save`, soft-deleted comments, mail and webhook calls awaited inside the request, Django's DDL with its
   constraint and index names created at start. Rules `requests.01` to `requests.07`, `auth.01` to `auth.06`,
   `data.01` to `data.10`, `effects.01`, `effects.02`, `build.01`, `build.02`.
2. **Hosted run 1: 470 of 470, noise floor 0 of 417** (run 50850566639, judge = port = 4b5ba776, before the rebase on
   `main`). Not taken further: reading the port after the run showed that NestJS only booted. `main.ts` registered one
   `app.use(...)` that handed every request to a hand-written regex router in `app/dispatch.ts`; there was not one
   `@Controller`. PREREG.md's setup says routes are Nest controllers and decorators and the answers outside a view
   come from the port's own exception filter. A pass of that port is a pass of a plain Node handler, so it does not
   prove this pack. Kept here as the result before the change.
3. **The port restructured to the registered shape** (commit 2912602b, by the same porter, same isolation, asked to
   keep every behaviour). The routes are `@Controller` methods in the original's definition order; the nine
   `MIDDLEWARE` entries are Nest functional middleware applied with `forRoutes('/')`; a global `UrlResolverGuard`
   and `CsrfViewGuard` (`APP_GUARD`) stand for Django's resolver and `CsrfViewMiddleware.process_view`; a `@Catch()`
   filter (`APP_FILTER`) answers the 404, 405, 400 and 500 pages; an `ExpressAdapter` subclass overrides `reply`, so
   a controller's answer and the filter's go through one response phase and are written as the view built them.
   Rules `routing.02`, `routing.03`, `routing.07`, `responses.01` to `responses.06`.
4. **Router defaults the porter found in the Nest and Express sources and neutralised, before any run of the new
   shape:** Express matches case-insensitively and with or without a trailing slash, and reads both settings when the
   adapter's constructor creates the router (so the Express instance is built in `main.ts` with both flags and given
   to the adapter, and `express` is listed as a dependency); Express serves `HEAD` with the `GET` route and lets a
   method fall through to a later route (`DELETE /api/articles/feed` would reach `DELETE /api/articles/:slug`); Nest
   strips one trailing slash from every route path, so jwt-ninja's `login/` is declared `login//`; `forRoutes('*')`
   mounts on `/{*path}` and skips paths whose params do not decode, `forRoutes('/')` does not; Express keeps `%2F` in
   a param and answers 400 for an undecodable one, so `req.url` is rebuilt from Django's decoded `path_info`. A smoke
   test without a database (the real controllers) showed the 405s, the 301s, the 404 page for `/API/tags` and
   `/api/tags/`, and the security headers on the 400 for a bad host. Rules `routing.01`, `routing.04` to `routing.06`,
   `build.03`.
5. **Hosted run 2 on the restructured port: 470 of 470, noise floor 0 of 417** (run 50984834511, judge = port =
   2912602b, after the rebase on `main` at 44eb127a, `fail_on: any`): 166 requests and 251 generated probes per side,
   six tables with the named checks, 46 access-matrix rows, 31 side effects captured on each side, no waiver. The
   original answered 90 x 200, 80 x 404, 73 x 401, 49 x 201, 47 x 422, 29 x 500, 15 x 204, 10 x 403, 9 x 400, 9 x 405
   and 6 x 409, and the port the same. No finding had to be fixed.
6. **The planted defects of PREREG.md written against the restructured port** (`rig/mutants.json`, commit 9bcd3b6d):
   the 20 ids and predictions as registered. Three are planted where this port's structure puts the mistake:
   `headers-only-on-routes` writes the filter's answers without the response phase (what an interceptor would do,
   since an interceptor never sees them); `guard-401-on-bad-token` and `guard-401-on-optional` turn the token error
   into the 401 a guard would answer; `etag-on` removes `disable('etag')`, which changes nothing here because the
   adapter writes with `res.end` (the prediction was already a miss). See PREREG.md "Amendments" and DEFECTS.md.
7. **Defect run: 15 of 20 caught, one wrong prediction** (run 50988353228). The four predicted misses were missed.
   `count-as-string` was predicted caught and missed: its patch removed `Number()` around `a.num_favorites`, but
   `core/db.ts` sets `types.setTypeParser(20, ...)`, so node-postgres already returns every int8 as a number and the
   answer did not change. Kept as a miss; replanted as `count-as-string-replanted` (`String(...)`, the value a port
   without the parser sends) and run alone: caught, 43 findings (run 51032772992). The global parser is the reason
   for `data.02`'s wording: parse int8 once, or wrap each count.

## Turned into rules

- `routing.01`: from entry 4
- `routing.02`: from entries 3 and 4
- `routing.03`: from entry 3
- `routing.04`: from entry 4
- `routing.05`: from entry 4
- `routing.06`: from entry 4
- `routing.07`: from entry 3
- `responses.01`: from entry 3
- `responses.02`: from entries 2 and 3
- `responses.03`: from entry 1
- `responses.04`: from entry 1
- `responses.05`: from entry 1
- `responses.06`: from entry 3
- `requests.01`: from entry 1
- `requests.04`: from entry 1
- `auth.02`: from entry 1
- `data.02`: from entries 1 and 7
- `build.03`: from entry 4

## Not turned into rules

- Entry 2's lesson is about reviewing a port, not porting: read the port's structure after the first green run, before
  taking it further. It is a review step of this repository's pack cards, not a Django-to-NestJS rule.
- The admin pages, `/docs` and `/openapi.json` (the porter served them from the source; the corpus requests none of
  them) stay a one-off of this application.
