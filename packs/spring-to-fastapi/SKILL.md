---
name: rewrite-anything-spring-to-fastapi
description: Port a Spring Boot (Java) REST backend to Python on FastAPI one endpoint group at a time, and check every response, header, database row and permission against the original with `rwa prove api`. Use when asked to rewrite, migrate or port a Spring Boot, Spring MVC or Spring Security service (or some of its endpoints) to Python, FastAPI or SQLAlchemy.
---

# Spring Boot to FastAPI

You port a running Spring Boot service to Python on FastAPI, with SQLAlchemy 2 Core for SQL. The original keeps
running as the reference; `rwa prove api` replays one request corpus against both and compares status, headers,
body, database rows and the permission matrix. An endpoint group is done when the same requests return the same
answers from both services and the rows each side stored are the same.

Status: experimental until a hosted CI run of the proof is on the ledger (see `proof/README.md`). The proof here was
measured on one application (the RealWorld backend, Spring Boot 2.6 with Spring Security, MyBatis and SQLite, 19
endpoints). It does not cover GraphQL, JPA, uploads, streaming, background jobs or performance.

## Guardrails

- Do not change the original service. It is the reference.
- Commit `proof/PREREG.md` before any port file.
- Put Spring's filter chain in one raw ASGI layer that wraps the FastAPI app, in Spring's order: Tomcat and the
  firewall, the security headers, CORS, the token filter, the URL rules, then 404, 405 and OPTIONS from a table of the
  original's mappings (`routing.01` to `routing.03`). FastAPI sees only a request a controller takes.
- No Pydantic model for a body Spring reads with Jackson, and no `HTTPException`: both answer FastAPI's
  `{"detail": ...}` where Spring answers something else (`json.01`, `routing.05`).
- No `HTTPBearer` and no Starlette `CORSMiddleware`: their answers differ from Spring Security's (`auth.01`,
  `headers.02`).
- Watch Python's look-alikes of Java: `str.strip()`, `int()`, `set()`, `re`'s `\s`, `datetime.isoformat()`
  (`java.*`, `json.06`).
- Add no cascade, clamp, validation or `updated_at` the original does not have; keep its 500s (`data.01`, `data.02`).

## How to work

The rewrite-anything kernel (K1 to K10) applies: the proof decides, a person decides waivers.
Don't: edit the original, a tolerance or a waiver to get a pass (K2, K4).

1. **Inventory.** The security config, the filters, each `*Api` controller, the parameter classes and their
   validators, the services, the mapper XML, the Flyway migration (`pre-port.*`, `mappings/original.md`).
2. **Run the original once** from its pinned commit with its own database; keep the exchanges.
3. **Scaffold**: the layer (`routing.*`), the token filter and the rules (`auth.*`), headers and CORS (`headers.*`),
   the body reader (`json.*`), the Java helpers (`java.*`), the schema and the store (`data.*`), the Dockerfile
   (`build.*`).
4. **Port one controller** in the original order of checks (`per-unit.*`).
5. **Compare.** `npx rewrite-anything prove api --config <config>`; `--no-probes --noise-runs 0` for a fast loop.
6. **Plant defects** one at a time and expect a finding; give every miss a reason (`proof/DEFECTS.md`).
7. **Report.** Keep the report, the board, the port log and the defect table with the port.

## Rules in this pack

Ids are short; the full id is `spring-to-fastapi/<id>`. Every file below starts with front matter (`when`, `level`,
`check`, `evidence`); see `docs/rules/STYLE.md`.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (5) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (6) |
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (5) |
| [mappings/auth.md](mappings/auth.md) | port, fix | auth | `auth.*` (5) |
| [mappings/build.md](mappings/build.md) | scaffold, prove | global, build | `build.*` (4) |
| [mappings/data.md](mappings/data.md) | port, fix | data | `data.*` (7) |
| [mappings/headers.md](mappings/headers.md) | port, fix | global, headers | `headers.*` (4) |
| [mappings/java.md](mappings/java.md) | port, fix | handlers, validation | `java.*` (6) |
| [mappings/json.md](mappings/json.md) | port, fix | handlers, serialization, validation | `json.*` (7) |
| [mappings/original.md](mappings/original.md) | plan, port, fix | routing, auth, errors, data | `keep.*` (10) |
| [mappings/routing.md](mappings/routing.md) | scaffold, port, fix | global, routing, errors | `routing.*` (6) |

## Where to run it

Run the proof in containers on a CI runner or a throw-away host, not against production: the corpus writes and
deletes. `docs/api-proofs.md` in the rewrite-anything repository describes the hosted workflow.
