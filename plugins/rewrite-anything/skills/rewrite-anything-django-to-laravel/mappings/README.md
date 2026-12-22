# Mappings and their evidence

Every mapping in this pack points at evidence: a proof run, a file of the port, a port log entry or an upstream page.

| Mapping | What it covers | Evidence |
|---|---|---|
| [original.md](original.md) | what the original does around and inside its views that a port must keep | [the original at its pin](https://github.com/c4ffein/realworld-django-ninja/tree/33b88f12b9d1b67bf26c330d5d293478fc97d797), [PREREG.md](../proof/PREREG.md) |
| [routing.md](routing.md) | Django URL resolution on Laravel's router, the 404, 405 and 500 pages, the error handler, 204 | [port](../../../examples/api-django-to-laravel/port/app/Django/Urls.php), [PORT-LOG](../proof/PORT-LOG.md) entries 1, 2, 5 |
| [headers.md](headers.md) | Django's middleware headers as one Laravel middleware, Symfony's defaults removed | [port](../../../examples/api-django-to-laravel/port/app/Django/DjangoMiddleware.php), [DEFECTS](../proof/DEFECTS.md) |
| [ninja.md](ninja.md) | the body, `DjangoGetter`, pydantic messages and order, emails, ints | [port](../../../examples/api-django-to-laravel/port/app/Ninja/Input.php) |
| [auth.md](auth.md) | PBKDF2, jwt-ninja sessions and HS256 tokens, TokenAuth | [port](../../../examples/api-django-to-laravel/port/app/Auth/TokenAuth.php) |
| [data.md](data.md) | Eloquent on Django's schema, followers, slugs, tags, slices, soft delete, collector, times, integrity errors | [port](../../../examples/api-django-to-laravel/port/app/Models/Article.php) |
| [effects.md](effects.md) | mail with Laravel's SMTP mailer, webhooks with its HTTP client | [port](../../../examples/api-django-to-laravel/port/app/Support/Effects.php), [side-effect patch](../../../examples/api-django-to-laravel/django-patches) |
| [build.md](build.md) | Composer, Dockerfile, environment | [Dockerfile](../../../examples/api-django-to-laravel/rig/Dockerfile.new) |
