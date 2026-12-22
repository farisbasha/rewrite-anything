---
when: phase=scaffold|port|fix, mode=api, area=global|routing|errors
level: must
check: G16
evidence: examples/api-django-to-laravel/port/app/Django/Urls.php
---
# Django URL resolution and django-ninja answers on Laravel's router

| id | Django | Laravel | Why |
|---|---|---|---|
| routing.01 | one URL pattern per path (`config/urls.py`, each app's `router`), resolved before the method; ninja's `PathView._not_allowed` answers 405 `Method not allowed` (`text/html`) with `Allow` listing the pattern's methods | `Route::any` per Django pattern, in Django's order, with a closure that dispatches `$request->getMethod()` to the view and writes the 405 itself | `Route::get`/`put`/`delete` per method let `DELETE /api/articles/feed` fall through to `/api/articles/{slug}`, where Django answers the feed pattern's 405 (planted defect `method-first-routes`). Laravel's own 405 also names `HEAD` beside every `GET`: `Router::get` registers `['GET', 'HEAD']` (planted defect `allow-with-head`). |
| routing.02 | an unknown path is Django's HTML 404 page (Django 5.2.1 `django/views/defaults.py`, `ERROR_PAGE_TEMPLATE`) for every method; a path with a trailing slash is not found (no `APPEND_SLASH` redirect: `CommonMiddleware` is not installed) | one `withExceptions(...)->render(...)` callback that answers the page for `NotFoundHttpException`; the global middleware answers the page for a decoded path ending in `/` | Laravel's handler answers `{"message": "Not Found"}` to a request that accepts JSON (planted defect `laravel-404-json`). Laravel 13.48 `UriValidator::matches` does `rtrim($path, '/')`, so `/api/tags/` would be `/api/tags` (planted defect `trailing-slash-matches`, predicted missed: no request ends in a slash). |
| routing.03 | the exception handlers of `config/urls.py`: `ResourceNotFound` 404 `{"errors": {"<resource>": ["not found"]}}`, `AuthorizationError` 403 named after the URL (`_resource_from_path`), `HttpError` 401, validation 422 | throw an `HttpResponseException` with the finished answer from any depth (`Pages::abort`); the 403 reads `$request->getPathInfo()` | A 403 on `DELETE /api/articles/x/comments/1` is `comment`, whatever the code that refused it. |
| routing.04 | anything unhandled (a database error, jwt-ninja's `APIError`, a negative slice, a 409 from a route that lists only 200 and 404) | every other `Throwable` is Django's HTML 500 page, reported to the log | The original answers Django's 500 page for bad tokens and negative pagination. |
| routing.05 | `HttpResponse(status=204)` for deletes: `Content-Type: text/html; charset=utf-8` and no body | the middleware puts `text/html; charset=utf-8` back on a 204 after `Response::prepare` | Symfony http-foundation 7.4.27 `Response::prepare` removes `Content-Type` from an empty answer (planted defect `no-content-type-204`). |

Read at the tags: Django 5.2.1 `django/views/defaults.py`, django-ninja v1.4.1 `ninja/operation.py`, Laravel v13.48.0
`Illuminate/Routing/Matching/UriValidator.php`, `Router.php` and `AbstractRouteCollection.php`, Symfony http-foundation v7.4.27 `Response.php`.

Calibrated: Django 5.2.1, django-ninja 1.4.1, Laravel 13.48, PHP 8.4.
