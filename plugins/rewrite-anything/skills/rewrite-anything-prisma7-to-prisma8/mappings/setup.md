---
when: phase=scaffold|port|fix, mode=api, area=data
level: must
check: review
evidence: examples/api-prisma7-to-prisma8/port/prisma.config.ts
---
# Install, contract and migrations

The upgrade keeps `prisma/schema.prisma`, the database and its data. Prisma 8 reads the schema through `prisma7Schema(...)`,
signs the existing database and owns the migrations from then on. Source: the official guide "Prisma ORM 6 or 7 to 8
(PostgreSQL)", https://www.prisma.io/docs/guides/upgrade-prisma-orm/postgresql, steps 1 to 6. Sample: port log entries
1 to 4.

| id | Prisma ORM 7 | Prisma 8 | Why |
|---|---|---|---|
| setup.01 | `prisma`, `@prisma/client`, `@prisma/adapter-pg` 7.x, `pg` pinned below 8.22 | `prisma@^8.0.1` (dev), `@prisma/orm-postgres`, `-framework`, `-family-sql`, `-target-postgres`, `-toolchain` all `^8.0.1`, `pg@^8.22`, `temporal-polyfill`, `dotenv` as a dependency; raise `pg` in the same `npm install` as the ORM packages | `@prisma/orm-target-postgres` 8.0.1 has the peer `pg@^8.22.0`: with `pg` pinned at 8.20.0 the guide's install order stops with ERESOLVE (port log 1). The runtime imports `dotenv/config`, so it is not a dev dependency. |
| setup.02 | `prisma generate` in `build`/`postinstall`, `prisma migrate dev`, `prisma db seed` | no generate; `contract emit` after each schema change; `migration plan` then `db migrate`; a seed script run with `tsx` | The Prisma 8 CLI exits 2 with `CLI.V7_COMMAND` on every Prisma 7 command, so a leftover script fails the build. |
| setup.03 | `prisma.config.ts` with `defineConfig` from `prisma/config` | `definePrismaConfig({ orm: defineConfig({ contract: prisma7Schema('prisma/schema.prisma', { requiredCapabilities: [...postgres18, ...postgresDriver] }), output: 'src/prisma', db: { connection } }) })` | Prisma 8 reads only its own config format; since rc.30 a contract without `requiredCapabilities` does not emit. |
| setup.04 | the database Prisma 7 migrated, `_prisma_migrations` | `prisma db sign` on every existing database (guide step 4), `migration plan --name init` once (it writes the baseline), commit `migrations/` and `src/prisma/contract.{json,d.ts}`; deploy runs `db sign && db migrate` | Follow the guide, but do not count on a missing `db sign` failing: on an unsigned database whose tables already match, Prisma 8.0.1's `db migrate` checks each operation's postcondition, skips the four that hold, and signs the database itself (port log 13; planted defect `deploy-without-sign`, missed). |
| setup.05 | `prisma/migrations/*.sql` | `migrations/app/<ts>_baseline/migration.ts` (plus `ops.json`, `migration.json`, a snapshot and `refs/db.json`); delete `prisma/migrations` | Migrations are TypeScript files that Prisma 8 plans; it does not read the old SQL folder, and the baseline describes what it built. |
| setup.06 | `module: ESNext`, `moduleResolution: node`, no `target`, run with `tsx` | `module: preserve`, `moduleResolution: bundler`, `resolveJsonModule`, `target: es2022`; JSON import with `with { type: 'json' }` | `moduleResolution: node` cannot resolve the `@prisma/orm-*` packages, and their type files use private class fields, which TypeScript refuses below ES2015 (port log 2). |
| setup.07 | `new PrismaClient({ adapter: new PrismaPg(...) })` | `src/db.ts`: `postgres({ contract: contractFromJson<Contract>(contractJson), url })` from `@prisma/orm-postgres/runtime` | One client file; every query starts at `db.orm.public.<Model>`. |
| setup.08 | a type change through `prisma migrate dev` | `prisma db update` asks for consent (`CLI.CONSENT_REQUIRED`, `--delete <Model.field>`) before an `ALTER TYPE` that can change values | Widening `timestamp(3)` to `timestamptz(6)` is such a change; the proof's schema table catches it (planted defect `updatedat-timestamptz6`). |

Calibrated: Prisma 7.0.0 to 8.0.1, PostgreSQL 17.7, Node 22, TypeScript 5.9.3.
