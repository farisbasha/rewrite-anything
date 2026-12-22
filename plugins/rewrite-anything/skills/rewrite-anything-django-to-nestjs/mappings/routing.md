---
when: phase=scaffold|port|fix, mode=api, area=global|routing|errors
level: must
check: G16
evidence: examples/api-django-to-nestjs/port/src/django/guards.ts
---
# Django URL resolution on Nest's router

| id | Django | NestJS | Why |
|---|---|---|---|
| routing.01 | Django's resolver is case sensitive and `api/tags` does not match `api/tags/` | build the Express instance yourself, `set('case sensitive routing', true)` and `set('strict routing', true)` on it, then pass it to the adapter (`new ExpressAdapter(instance)`) | Express matches `/API/TAGS` and `/api/tags/` by default; the router reads both flags when the adapter's constructor creates it, so setting them on `app.getHttpAdapter()` later is too late. |
| routing.02 | one URL pattern per path, first match wins; the view then answers 405 `Method not allowed` (HTML) with `Allow` for another method (ninja `PathView._not_allowed`) | a global guard (`APP_GUARD`) that resolves `path_info` against a table built from the controllers' own decorators and lets a handler run only when the first pattern is this handler's route and has the method; otherwise throw the 405 | Express answers `HEAD` with the `GET` route and lets `DELETE /api/articles/feed` fall through to `DELETE /api/articles/:slug`; Django answers 405 for both. |
| routing.03 | an unknown path is Django's HTML 404 page; a known path with a method no route has is the 405 page | a `@Catch()` filter registered with `APP_FILTER`: a `NotFoundException` becomes the 405 with `Allow` when the path resolves, else the 404 page (`django/views/defaults.py` text) | Nest's own answer is JSON `{"message":"Cannot GET ...","error":"Not Found","statusCode":404}`. Planted defects `nest-404-json`, `nest-405-as-404`. |
| routing.04 | Django resolves the decoded `PATH_INFO`: `%2F` is a separator, broken UTF-8 stays text | in the first middleware, rebuild `req.url` from the decoded path, each segment `encodeURIComponent`-ed, before the router sees it | Express matches the raw URL, keeps `%2F` inside a `:param` and answers 400 "Failed to decode param" itself. |
| routing.05 | the middleware runs for every request, matched or not | `consumer.apply(...).forRoutes('/')` (plain string) | `forRoutes('*')` mounts on `/{*path}` in Nest 11, hides the path from the middleware and skips paths whose params fail to decode. |
| routing.06 | `auth/login/` and other jwt-ninja routes end with a slash; APPEND_SLASH answers 301 for the path without it | declare such a route as `login//` (Nest strips one trailing slash from every route path) and do APPEND_SLASH in the Common middleware's response phase | Nest registers `@Post('login/')` as `/auth/login`. |
| routing.07 | the root `/` resolves to ninja's `default_home`, which raises `Http404` outside the API handlers | a controller method that throws the 404 your filter renders as Django's page | It is the HTML page, not ninja's JSON 404. |

Read at the tags: Django 5.2.1 `django/urls/resolvers.py`, `django/views/defaults.py`, django-ninja v1.4.1
`ninja/operation.py`, NestJS 11.2 `@nestjs/core/router`, `@nestjs/platform-express/adapters/express-adapter.js`,
Express 5.2 `lib/application.js`.

Calibrated: NestJS 11.2.14, Express 5.2.1.
