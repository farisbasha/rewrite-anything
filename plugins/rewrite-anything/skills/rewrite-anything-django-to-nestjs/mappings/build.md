---
when: phase=scaffold|prove, mode=api, area=global|build
level: should
check: review
evidence: examples/api-django-to-nestjs/rig/Dockerfile.new
---
# Build and environment

| id | Django | NestJS | Why |
|---|---|---|---|
| build.01 | `runserver` serves the original | `tsc` in a two-stage `node:22` image, `npm ci` from the lockfile, `npm prune --omit=dev`, `node dist/main.js` | `port/` holds source only; the judge builds it. |
| build.02 | settings come from the environment (`DATABASE_URL`, `SECRET_KEY`) | read the same variables from the environment (`DATABASE_URL`, `JWT_SECRET`); the JWT secret is Django's `SECRET_KEY` | Tokens and the database must be the same on both sides. |
| build.03 | `express` is a dependency of `@nestjs/platform-express` | list `express` at the same exact version in `dependencies` when `main.ts` creates the instance itself (routing.01) | A hoisted copy is not a declared dependency. |
