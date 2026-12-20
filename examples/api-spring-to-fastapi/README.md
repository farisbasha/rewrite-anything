# Example: RealWorld (Conduit), Spring Boot 2.6 to FastAPI 0.168 (Python)

A Python port (FastAPI on uvicorn, SQLAlchemy 2 Core over sqlite3, PyJWT, bcrypt) of the Spring Boot RealWorld
backend, checked with `rwa prove api` against the original built from its pinned commit on Java 11. Pack:
[packs/spring-to-fastapi](../../packs/spring-to-fastapi).

Status: **not run yet.** The numbers come from the hosted run and are written here only from
`results/proof-report.v0.json`.

## Reproduce it

In CI: Actions, "API proof (hosted)", `pair` = `api-spring-to-fastapi`. Locally, with Docker, Node 20 or newer, git,
curl and bash 4 (see [docs/api-proofs.md](../../docs/api-proofs.md)):

```bash
npm ci && npm run build
scripts/api-proof/run.sh examples/api-spring-to-fastapi out     # report, findings, board, logs in ./out
```

Containers and images are named `rwa-sf-*`; the host ports are 18351 (original) and 18352 (port). Unit tests of the
port: `cd examples/api-spring-to-fastapi/port && python -m pytest tests` (Python 3.12+, `requirements.txt` and pytest).
