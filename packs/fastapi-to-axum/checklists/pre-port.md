---
when: phase=plan|scaffold, mode=api
level: should
check: review
evidence: packs/fastapi-to-axum/proof/PREREG.md
---
# Before the port

- pre-port.01 The original builds from its pinned commit in Docker, with the versions of its lock file, and answers on its port.
- pre-port.02 Tests of the original pass, or the failing ones are listed.
- pre-port.03 Each side has its own database, created fresh on reset, with the original's migration.
- pre-port.04 Read `app/main.py` and the exception handlers before the first endpoint: what the original answers for errors is most of what a probe sees (`mappings/original.md`).
- pre-port.05 Write down the versions of FastAPI, Starlette, pydantic and uvicorn from the lock file and read their sources at those versions: the texts and the order of checks come from there, not from the current documentation.
