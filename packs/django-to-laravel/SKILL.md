---
name: rewrite-anything-django-to-laravel
description: Port a Django (django-ninja or Django REST style) JSON API to Laravel one endpoint at a time, and check every response, database row, mail, webhook and permission against the original with `rwa prove api`. Use when asked to rewrite, migrate or port a Django or Python backend (or some of its endpoints) to Laravel or PHP.
---

# Django to Laravel

You port a running Django service to Laravel (PHP): Laravel's router used only to match, one middleware in place of
Laravel's defaults, Eloquent on Django's own tables. The original keeps running as the reference. `rwa prove api`
replays one request corpus against both and compares status, headers, body, database rows, side effects (mail and
webhooks) and the permission matrix. An endpoint is done when the same requests return the same answers from both
services and the rows and side effects are the same.

Status: experimental until a hosted CI run of the proof is on the ledger (see `proof/README.md`). The proof here was
measured on one application: the Django Ninja RealWorld backend with mail and webhook side effects, PostgreSQL and 19
routes. It does not cover the Django admin, Django REST framework serializers, CORS with an `Origin`, uploads,
background jobs or performance.

## Guardrails

- Do not change the original service. It is the reference, mistakes included.
- An endpoint is done only when the same request returns the same status, body, headers, rows and side effects from
  both sides.
- Keep a `MAPPING.md` next to the port: every original file, the new file, every rule used.
- Write the requests down before the port (`proof/PREREG.md`), and do not change them after it starts.
- Keep the original's database schema: the port reads and writes Django's tables, not Laravel's conventions.
- Switch off what Laravel adds that Django does not have: its global middleware, its JSON errors, Symfony's
  `Cache-Control`, bcrypt, Eloquent's timestamps and whole-second dates.

## Method

1. **Inventory.** List the URL patterns (`config/urls.py`, each app's `api.py`), the exception handlers, `MIDDLEWARE`
   in `config/settings.py`, the input schemas with their validators, the models' `save()` and managers, and every
   call that sends mail or calls out (`mappings/original.md`).
2. **Run the original** from its pinned commit with its own database, and keep its recorded answers.
3. **Scaffold**: one `Route::any` per Django pattern and the pages (`routing.*`), one global middleware (`headers.*`),
   the body reader and validators (`ninja.*`), the schema and the models (`data.*`), passwords and tokens
   (`auth.*`), the side effects (`effects.*`), the Dockerfile (`build.*`).
4. **Port one view** in the original's order: authentication, body, lookup, permission, write, side effect, answer
   (`per-unit.*`).
5. **Compare.** `npx rewrite-anything prove api --config <config>`; `--no-probes --noise-runs 0` for a fast loop.
6. **Plant defects** one at a time and expect a finding; give every miss a reason (`proof/DEFECTS.md`).
7. **Report.** Keep the report, the board, the port log and the defect table with the port.

## Rules in this pack

Ids are short; the full id is `django-to-laravel/<id>`. Cite them in your mapping rows. Every file below starts with
front matter (`when`, `level`, `check`, `evidence`) and every rule has an id; see `docs/rules/STYLE.md`.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (3) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (4) |
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (4) |
| [mappings/original.md](mappings/original.md) | plan, port, fix | routing, auth, errors, data, headers | `keep.*` (10) |
| [mappings/routing.md](mappings/routing.md) | scaffold, port, fix | global, routing, errors | `routing.*` (5) |
| [mappings/headers.md](mappings/headers.md) | port, fix | global, headers | `headers.*` (4) |
| [mappings/ninja.md](mappings/ninja.md) | port, fix | handlers, validation, serialization | `ninja.*` (7) |
| [mappings/auth.md](mappings/auth.md) | port, fix | auth | `auth.*` (4) |
| [mappings/data.md](mappings/data.md) | scaffold, port, fix | data, query | `data.*` (10) |
| [mappings/effects.md](mappings/effects.md) | port, fix | effects | `effects.*` (4) |
| [mappings/build.md](mappings/build.md) | scaffold, prove | global, build | `build.*` (3) |

## Where to run it

Run the proof in containers on a CI runner or a throw-away host, not against production: the corpus writes, deletes
and sends mail. `docs/api-proofs.md` in the rewrite-anything repository describes the hosted workflow.
