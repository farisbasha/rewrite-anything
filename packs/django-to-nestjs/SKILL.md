---
name: rewrite-anything-django-to-nestjs
description: Port a Django backend to NestJS one endpoint at a time and check each response against the original. Use when asked to rewrite, migrate or port a Django service (or some of its endpoints) to NestJS.
---

# Django to NestJS

Port a Django service to NestJS (TypeScript) endpoint by endpoint, keeping the status codes, the JSON, the headers, the database rows
and the side effects the same, and prove it with `rwa prove api`. The rules come from a NestJS port of the Django Ninja
RealWorld original (Django 5.2, django-ninja, PostgreSQL, with mail and webhook side effects) and its proof log:
`examples/api-django-to-nestjs`.

## Guardrails

- Do not change the original. It is the reference, mistakes included.
- An endpoint is done only when the same request returns the same status, body, headers, rows and side effects from
  both sides.
- Keep a `MAPPING.md` next to the port: every original file, the new file, every rule used.
- Write the requests down before the port (`proof/PREREG.md`), and do not change them after it starts.
- Keep the original's database schema: the port reads and writes Django's tables.

## Method

1. **Inventory.** List the URL patterns (`config/urls.py`, each app's `api.py`), the exception handlers, `MIDDLEWARE`
   in `config/settings.py`, the input schemas with their validators, the models' `save()` and managers, and every
   call that sends mail or calls out.
2. **Run the original once.** Build it from its pinned commit in Docker (`rig/Dockerfile.old` of the proof folder).
3. **Port what Django does around the views first** (`mappings/original.md`, `routing.md`, `responses.md`): URL
   resolution, the error pages and the middleware headers are most of what an unknown request sees. In NestJS that is
   the Express instance's router flags, one Nest middleware per `MIDDLEWARE` entry, a resolver guard, an exception
   filter and an adapter whose `reply` writes the view's answer.
4. **Port one endpoint.** Read the view and everything it calls, then use `mappings/`. Each Ninja operation is a
   controller method that returns the view's whole answer; authentication and validation stay inside it.
5. **Answer outside the controllers too.** Nest's own 404 JSON, its guards' 401 and 403, `ValidationPipe`'s 400
   and `@Post`'s default 201 are not what Django answers; an exception filter and explicit status codes keep Django's.
6. **Compare.** Run `rwa prove api`; fix the port, never the original.
7. **Report.** Keep the reports and the port log with the port.

## Rules in this pack

Ids are short; the full id is `django-to-nestjs/<id>`. Cite them in your mapping rows. Every file below starts with front
matter (`when`, `level`, `check`, `evidence`) and every rule has an id; see `docs/rules/STYLE.md`.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (4) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (5) |
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (6) |
| [mappings/original.md](mappings/original.md) | plan, port, fix | routing, auth, errors, data, headers | `keep.*` (10) |
| [mappings/routing.md](mappings/routing.md) | scaffold, port, fix | global, routing, errors | `routing.*` (7) |
| [mappings/responses.md](mappings/responses.md) | scaffold, port, fix | global, headers, serialization | `responses.*` (6) |
| [mappings/requests.md](mappings/requests.md) | port, fix | handlers, validation | `requests.*` (7) |
| [mappings/auth.md](mappings/auth.md) | port, fix | auth | `auth.*` (6) |
| [mappings/data.md](mappings/data.md) | scaffold, port, fix | data, query | `data.*` (10) |
| [mappings/effects.md](mappings/effects.md) | port, fix | effects | `effects.*` (2) |
| [mappings/build.md](mappings/build.md) | scaffold, prove | global, build | `build.*` (3) |
