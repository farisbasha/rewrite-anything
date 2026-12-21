---
name: rewrite-anything-express-to-fastapi
description: Port an Express backend to FastAPI one endpoint at a time and check each response against the original. Use when asked to rewrite, migrate or port an Express service (or some of its endpoints) to FastAPI.
---

# Express to FastAPI

You port a running Express service to FastAPI. The original keeps running as the reference; `rwa prove api` replays
one request corpus against both and compares status, headers, body, database rows and the permission matrix. An
endpoint group is done when the same requests return the same responses from both services, the rows each side stored
are the same, and the access matrix shows no new open door.

The target is Python: FastAPI on uvicorn, SQLAlchemy 2 on the same database, the `bcrypt` package. FastAPI's own
conveniences answer differently from Express (Pydantic's 422 `{"detail": [...]}`, Starlette's 405, its 307 slash
redirect, its case-sensitive paths, `CORSMiddleware` only for requests with an `Origin`), so the port keeps Express's
behaviour in front of FastAPI and reads request values as JavaScript values.

Status: experimental until the proof is in the ledger (see `proof/README.md`). Measured on one application: the
RealWorld backend on Express 5, Sequelize 6 and Postgres (19 endpoints), the original the other express-to-* packs use.
It does not cover streaming, uploads, websockets, background jobs, load or other ORMs.

## Guardrails

- Do not change the original service. It is the reference.
- An endpoint is done only when the same request returns the same response from both services.
- Keep a `MAPPING.md` next to the new service: every original file, the new file, every rule used.
- No Pydantic model for a request body or query the original reads without validation (`original.06`).
- Errors keep the original's envelope and status: never let FastAPI's `HTTPException` or validation answer (`original.05`).

## Method

1. **Inventory.** List `app.use` and the routers in registration order, the middleware (CORS, body parser, token),
   the error handler, the models and every place that reads `req.body`, `req.query`, `req.params`, `req.headers`
   (`original.*`).
2. **Run the original once** from its pinned commit with its own database, and keep the schema its ORM created and
   the statements it sent. Read the answers of a run: many 500 bodies are JavaScript or database error texts.
3. **Scaffold the FastAPI service** with the original's environment variables, SQLAlchemy models of that schema and
   one layer in front of FastAPI that runs CORS, the body parser and Express's route matching in Express's order.
4. **Port one endpoint.** Read the original handler and everything it calls, then use `mappings/`.
5. **Compare.** `npx rewrite-anything prove api --config <config>`; `--no-probes --noise-runs 0` while fixing, the full
   run for the result. Fix one cause per run and write it in the port log.
6. **Report.** Keep the comparison output with the port; plant defects with `node scripts/api-proof/mutants.mjs`.

## Rules in this pack

Ids are short; the full id is `express-to-fastapi/<id>`. Cite them in your mapping rows. Every file below starts with front matter
(`when`, `level`, `check`, `evidence`) and every rule has an id; see `docs/rules/STYLE.md`.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (5) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (6) |
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (5) |
| [mappings/original.md](mappings/original.md) | plan, scaffold, port | all | `original.*` (8) |
| [mappings/routing.md](mappings/routing.md) | scaffold, port, fix | routing, headers, errors, auth | `routing.*` (8), `errors.*` (2), `auth.*` (2) |
| [mappings/runtime.md](mappings/runtime.md) | port, fix | requests, errors, validation | `js.*` (12) |
| [mappings/data.md](mappings/data.md) | scaffold, port, fix | data | `data.*` (10) |
