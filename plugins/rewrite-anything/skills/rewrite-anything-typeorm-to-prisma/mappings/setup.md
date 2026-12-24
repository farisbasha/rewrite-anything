---
when: phase=scaffold|port, mode=api, area=data
level: must
check: rwa prove api
evidence: examples/api-typeorm-to-prisma/port/package.json
---
# A TypeORM project (NestJS, CommonJS) set up for Prisma ORM 8

Sample: `examples/api-typeorm-to-prisma/port/` (`package.json`, `tsconfig.json`, `prisma.config.ts`,
`src/prisma/`, `migrations/`).

| id | TypeORM | Prisma ORM 8 port | Why |
|---|---|---|---|
| setup.01 | `typeorm`, `@nestjs/typeorm`, `pg` 8.20 | `prisma` (dev), `@prisma/orm-postgres`, `-framework`, `-family-sql`, `-target-postgres`, `-toolchain` 8.0.1, `pg` ≥ 8.22 | `@prisma/orm-target-postgres` 8.0.1 has a peer dependency `pg ^8.22.0`: `npm install` stops with ERESOLVE on the original's pin. |
| setup.02 | a CommonJS application compiled by `tsc` (`"module": "commonjs"`) | `"module": "nodenext"`, `"moduleResolution": "nodenext"`, `"resolveJsonModule": true`; import `contract.json` without `with { type: 'json' }`; no `"type": "module"` | Prisma ORM docs, `cli/orm-init`, "In a CommonJS project"; `commonjs` with `node` resolution cannot find the Prisma packages. |
| setup.03 | `TypeOrmModule.forRootAsync({ useClass: TypeOrmConfigService })` | a global Nest module with one client, `postgres({ contract, url })`, closed in `onModuleDestroy` | One client per process, as the DataSource was. |
| setup.04 | `DATABASE_HOST`, `DATABASE_PORT`, ... (or `DATABASE_URL`) | build one URL from the same variables (`src/prisma/database-url.ts`), used by the client and `prisma.config.ts` | The deployment's settings stay as they were. |
| setup.05 | `migration:run` / `seed:run:relational` scripts | `migration:run` = `prisma db migrate --yes`, the seeds on the client, same script names | The start command of the deployment does not change. |
| setup.06 | migrations in `src/database/migrations` compiled with the app | `migrations/` at the project root with its own `package.json` `{ "type": "module" }`, left out of the Nest build (`tsconfig.build.json`) | A planned `migration.ts` is ES module code run by Node to recompile itself; in a CommonJS package it runs with a reparse warning. The sample's `prebuild` recompiles it (`migration:emit`) only so that schema defects can be planted as one edit; do not re-run the `migration.ts` of a migration a database has already applied (Prisma ORM's own warning). |
| setup.07 | entities that extend `BaseEntity` with decorators | plain classes with the same names and fields | The mappers and services keep working; `constructor.name` still gives `__entity` (reads.05). |

Calibrated: NestJS 11.1.18, TypeScript 5.9.3, Node.js 24.14.1 in the proof images (22.23 locally).
