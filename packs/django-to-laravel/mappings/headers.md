---
when: phase=port|fix, mode=api, area=global|headers
level: must
check: G16
evidence: examples/api-django-to-laravel/port/app/Django/DjangoMiddleware.php
---
# Response headers: Django's middleware as one Laravel middleware

`MIDDLEWARE` in `config/settings.py` adds headers to every answer, the 404, 405 and 500 pages included. Read at the
tags: Django 5.2.1 `django/middleware/security.py` (`headers.setdefault`), `django/middleware/clickjacking.py`,
`django/contrib/sessions/middleware.py` (`patch_vary_headers(response, ("Cookie",))` when the session was read) and
django-cors-headers 4.3.1 `corsheaders/middleware.py`. On the Laravel side: Laravel v13.48.0
`Foundation/Configuration/Middleware.php` (the default global stack) and Symfony http-foundation v7.4.27
`ResponseHeaderBag.php` (`computeCacheControlValue`).

| id | Django | Laravel | Why |
|---|---|---|---|
| headers.01 | `SecurityMiddleware` and `XFrameOptionsMiddleware`: `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin`, `Cross-Origin-Opener-Policy: same-origin`, `X-Frame-Options: DENY`, each only when the answer has none | `$middleware->use([DjangoMiddleware::class])` in `bootstrap/app.php`: the only global middleware, around the router, so the 404 and 500 pages get the headers too; set-if-absent | `use()` replaces Laravel's defaults (`TrimStrings`, `ConvertEmptyStringsToNull`, `ValidatePostSize` ...); planted defect `laravel-middleware-defaults`. |
| headers.02 | no `Cache-Control` on any answer | remove `Cache-Control` in the middleware | Symfony's `ResponseHeaderBag` adds `Cache-Control: no-cache, private` to every answer that has none (planted defect `cache-control-default`). |
| headers.03 | `CorsMiddleware` (`CORS_ORIGIN_ALLOW_ALL = True`): `Vary: origin` on every answer, `Access-Control-Allow-Origin: *` only with an `Origin` | the same middleware: add `origin` to `Vary`, the `*` when the request has an `Origin` | `Vary` is compared as a set. The corpus sends no `Origin`: the `*` is ported from the source, not proven (planted defect `cors-origin-not-echoed`, predicted missed). Laravel's `HandleCors` is not used: its answers depend on `config/cors.php`. |
| headers.04 | `list_articles` reads the lazy `request.user`: `SessionMiddleware` adds `Vary: Cookie` to its answers, a 500 too, not to ninja's 422 for a bad query | the list view checks the query first, then runs the view in a try and adds `Cookie` to `Vary` on whatever it answers | Planted defect `vary-cookie-dropped`. |

Calibrated: Django 5.2.1, django-cors-headers 4.3.1, Laravel 13.48.
