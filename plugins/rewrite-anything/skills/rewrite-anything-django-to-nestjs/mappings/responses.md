---
when: phase=scaffold|port|fix, mode=api, area=global|headers|serialization
level: must
check: G16
evidence: examples/api-django-to-nestjs/port/src/django/handler.ts
---
# Django's answers and middleware on NestJS

| id | Django | NestJS | Why |
|---|---|---|---|
| responses.01 | the view sets the status (`200` for a login, `201` for a create, `204` for a delete) | let a controller return the whole answer (status, headers, cookies, body) and override the adapter's `reply` (`class extends ExpressAdapter`) to write it as is | `@Post` defaults to 201, and `res.send`/`res.json` add a Content-Type, an ETag and a 304 for a conditional request. Planted defect `post-201-default`. |
| responses.02 | `MIDDLEWARE` in `config/settings.py` (Security, Session, Common, Csrf, Auth, Messages, XFrameOptions, Cors, Common): request phase outside in, response phase inside out | one Nest functional middleware per entry for the request phase, applied in settings order; one `finish()` that runs the response phase of the entries the request passed, then writes, called by `reply`, by the exception filter and by a middleware that answers early | Headers set in an interceptor reach only matched routes: the 404, 405 and 500 pages would miss the security headers and `Vary: origin`. Planted defect `headers-only-on-routes`. |
| responses.03 | `SecurityMiddleware` and `XFrameOptionsMiddleware` use `setdefault`; `django-cors-headers` adds `Vary: origin` to every answer | set-if-absent in the response phase; `patch_vary_headers` appends, so a view's `Vary: Cookie` comes first | Compared on every answer, the error pages included. |
| responses.04 | `SessionMiddleware` adds `Vary: Cookie` only when `request.session` was read, which `list_articles` does through the lazy `request.user` | mark the request when a view reads the lazy user (`req.currentUser()`), and add `Vary: Cookie` in the response phase | A view that reads only the user an auth class set drops the header. Planted defect `vary-cookie-dropped`. |
| responses.05 | `HttpResponse(status=204)` keeps `Content-Type: text/html; charset=utf-8` | write the content type yourself on a 204 | The judge compares the content type as sent. |
| responses.06 | `X-Powered-By` and `ETag` are not sent | `disable('x-powered-by')` and `disable('etag')` on the Express instance | Not compared by the judge, but a client acts on `ETag`. |

Read at the tags: Django 5.2.1 `django/core/handlers/base.py`, `django/middleware/security.py`,
`django/contrib/sessions/middleware.py`, django-cors-headers 4.3.1 `corsheaders/middleware.py`,
`@nestjs/platform-express` 11.2.14 `adapters/express-adapter.js` (`reply`).

Calibrated: NestJS 11.2.14.
