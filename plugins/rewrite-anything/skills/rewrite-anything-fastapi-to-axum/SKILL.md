---
name: rewrite-anything-fastapi-to-axum
description: Port a FastAPI backend to Rust (Axum) one endpoint at a time and check each response against the original. Use when asked to rewrite, migrate or port a FastAPI service (or some of its endpoints) to Rust (Axum).
---

# FastAPI to Rust (Axum)

Port a FastAPI service to Rust on Axum route by route, keeping the status codes, the JSON, the headers and the database
rows the same, and prove it with `rwa prove api`. This pack is pre-registered on the RealWorld FastAPI original
(FastAPI 0.79, pydantic 1.9, asyncpg, PostgreSQL) and its port has not started: it lists what the original and its
framework do around the endpoints that an Axum port must keep, and the Axum default that answers differently; the Axum
rules come from the port log.

## Guardrails

- Do not change the original. It is the reference, mistakes included.
- An endpoint is done only when the same request returns the same status, body, headers and rows from both sides.
- Keep a `MAPPING.md` next to the port: every original file, the new file, every rule used.
- Write the requests down before the port (`proof/PREREG.md`), and do not change them after it starts.
- Keep the original's database schema and SQL text: the port reads and writes the same tables in the same order.
- No serde model with `String` fields for a request body pydantic 1 reads, and no `Json` extractor: both refuse what
  the original accepts or answer what it does not (`keep.02`, `keep.03`, `keep.06`).

## Method

1. **Inventory.** List the routers (`APIRouter`, `include_router` prefixes), every `Depends` of every route, the
   request and response models with their `Config` (aliases, `orm_mode`), the exception handlers and the middleware.
2. **Run the original once.** Build it from its pinned commit with the versions of its lock file in Docker
   (`rig/Dockerfile.old` of the proof folder).
3. **Port what answers before the endpoints first** (`mappings/original.md`): routing, body reading, dependencies and
   validation errors are most of what an unknown or bad request sees.
4. **Port one endpoint.** Read the route and every dependency it calls, then use `mappings/`.
5. **Compare.** Run `rwa prove api`; fix the port, never the original.
6. **Report.** Keep the reports and the port log with the port.

## Rules in this pack

Ids are short; the full id is `fastapi-to-axum/<id>`. Cite them in your mapping rows. Every file below starts with
front matter (`when`, `level`, `check`, `evidence`) and every rule has an id; see `docs/rules/STYLE.md`.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (3) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (4) |
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (5) |
| [mappings/original.md](mappings/original.md) | plan, port, fix | routing, auth, errors, data | `keep.*` (11) |
