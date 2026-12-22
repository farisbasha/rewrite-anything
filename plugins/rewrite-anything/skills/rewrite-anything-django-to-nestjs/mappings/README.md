# Mappings and their evidence

Every mapping in this pack points at evidence: a proof run, a file of the port, a port log entry or an upstream page.

| Mapping | What it covers | Evidence |
|---|---|---|
| [original.md](original.md) | what the original does around and inside its views that a port must keep | [the original at its pin](https://github.com/c4ffein/realworld-django-ninja/tree/33b88f12b9d1b67bf26c330d5d293478fc97d797), [PREREG.md](../proof/PREREG.md) |
| [routing.md](routing.md) | Django's URL resolver on Nest's router: strict and case-sensitive routing, the resolver guard, the 404 and 405 pages in an exception filter, decoded paths, trailing slashes | [port](../../../examples/api-django-to-nestjs/port/src/django/guards.ts), [filter](../../../examples/api-django-to-nestjs/port/src/django/exception.filter.ts), [PORT-LOG](../proof/PORT-LOG.md) entries 3 and 4 |
| [responses.md](responses.md) | the view's own status through the adapter's `reply`, `MIDDLEWARE` as Nest middleware plus one response phase, `Vary`, 204 | [port](../../../examples/api-django-to-nestjs/port/src/django/handler.ts), [DEFECTS](../proof/DEFECTS.md) |
| [requests.md](requests.md) | the raw body, Python JSON, pydantic messages and order, `DjangoGetter`, emails, character lengths | [port](../../../examples/api-django-to-nestjs/port/src/api/ninja.ts) |
| [auth.md](auth.md) | TokenAuth in the operation runner, jwt-ninja sessions, PBKDF2, `jsonwebtoken` | [port](../../../examples/api-django-to-nestjs/port/src/core/auth.ts) |
| [data.md](data.md) | Django's schema in node-postgres, counts, tags, followers, soft delete, slices, slugs, set order, times, the one transaction | [port](../../../examples/api-django-to-nestjs/port/src/api/data.ts) |
| [effects.md](effects.md) | mail with `nodemailer`, webhooks with `fetch` | [port](../../../examples/api-django-to-nestjs/port/src/core/effects.ts), [side-effect patch](../../../examples/api-django-to-nestjs/django-patches) |
| [build.md](build.md) | the image, environment, the `express` dependency | [Dockerfile](../../../examples/api-django-to-nestjs/rig/Dockerfile.new) |
