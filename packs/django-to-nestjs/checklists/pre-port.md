---
when: phase=plan|scaffold, mode=api
level: should
check: review
evidence: packs/django-to-nestjs/proof/PREREG.md
---
# Before the port

- pre-port.01 The original builds and runs from its pinned commit with its own PostgreSQL and Django's migrations.
- pre-port.02 Tests of the original pass, or the failing ones are listed.
- pre-port.03 The same seed data is available to both sides.
- pre-port.04 Read `config/urls.py`, `config/settings.py` (`MIDDLEWARE`) and every `schemas.py` before the first endpoint: the exception handlers, the middleware and the validators decide most answers (`mappings/original.md`).
- pre-port.05 `main.ts` creates the Express instance with strict and case-sensitive routing, `x-powered-by` and `etag` off, and passes it to an adapter whose `reply` writes the view's answer as is (`routing.01`, `responses.01`).
- pre-port.06 The middleware chain, the resolver guard and the exception filter exist before the first controller (`responses.02`, `routing.02`, `routing.03`).
