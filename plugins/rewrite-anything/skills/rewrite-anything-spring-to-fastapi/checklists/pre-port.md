---
when: phase=plan|scaffold, mode=api
level: should
check: review
evidence: packs/spring-to-fastapi/proof/PREREG.md
---
# Before the port

- pre-port.01 The original builds from its pinned commit in Docker and answers on its port.
- pre-port.02 Tests of the original pass, or the failing ones are listed.
- pre-port.03 Each side has its own database file, created fresh on reset.
- pre-port.04 Read `WebSecurityConfig` and every filter before the first endpoint: list the `permitAll` matchers, the CORS configuration and the exception handlers (`mappings/original.md`).
- pre-port.05 List what Starlette, FastAPI and uvicorn answer by themselves (405, 307 slash redirect, 422, CORS, `/docs`) and keep each one away from the requests the original answers (`keep.*`).
