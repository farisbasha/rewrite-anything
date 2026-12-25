# Port log: typeorm-to-prisma

Written while you port, not after. Each time the original surprised you, the pack was silent or wrong, or a proof run
found a difference, add one entry. Then turn the entries that will happen again into rules (card
`harness/contrib/pack/3-port.md`). `rwa pack done typeorm-to-prisma` checks this file.

## What I read

- The original at 9620f159 (relational variant): `src/*/infrastructure/persistence/relational/**` (entities, mappers,
  repositories, modules), `src/users/users.service.ts`, `src/auth/auth.service.ts`, `src/files/**`,
  `src/database/migrations/1715028537217-CreateUser.ts`, `src/database/seeds/relational/**`,
  `src/database/typeorm-config.service.ts`, `src/app.module.ts`, `src/utils/relational-entity-helper.ts`,
  `env-example-relational`, `relational.e2e.Dockerfile`, `package.json`.
- The original's SQL, from TypeORM's query log while it served the corpus on a local macOS machine: the statement of every
  repository call (two-query paging, the `RETURNING` lists of INSERT and UPDATE, `softDelete` and `update` without a
  soft-delete condition, the session read that joins the user with `"deletedAt" IS NULL` in the ON clause).
- TypeORM 0.3.28 source in the original's `node_modules`: `persistence/SubjectExecutor.js`
  (`updateSpecialColumnsInInsertedAndUpdatedEntities`), `query-builder/transformer/RawSqlResultsToEntityTransformer.js`
  (`transformColumns`, `transformJoins`), `query-builder/transformer/PlainObjectToNewEntityTransformer.js`.
- Prisma ORM 8 docs (prisma.io/docs, 23 Dec 2026): release status and supported versions, "Coming from Prisma ORM 7",
  add to an existing PostgreSQL project, `cli/orm-init` ("In a CommonJS project"), data modeling, relations and joins,
  generating, editing and applying migrations, the migration API, the ORM client, raw queries, the SQL query builder,
  transactions.
- This repository: `harness/contrib/pack*.md`, `docs/api-proofs.md`, the sequelize-to-drizzle proof and pack (schema
  tables, timestamps table, scout branch), the prisma7-to-prisma8 branch for Prisma ORM 8 files.

## Log

<!-- At least three entries. One line each is enough: what happened, the evidence (a file, a finding, a run), what you did. -->

1. `rwa detect` offered nothing from TypeORM (no `typeorm` feature for NestJS or Node servers). Added it first (#1093).
2. Target: Prisma ORM 8.0.1 (released 22 Dec 2026), not 7. The docs call 8 the current release and production-ready on
   PostgreSQL, Prisma ORM 7 stays supported until June 2028, and a new port should not start on the line being left.
   8 needs Node.js 22.18+ / 24.11+ and TypeScript 5.9+; the original already has TypeScript 5.9.3.
3. `npm ci` fails on the original's own lock file ("Missing: gcp-metadata@7.0.1"); upstream's
   `relational.e2e.Dockerfile` uses `npm install`, so `rig/Dockerfile.old` does too. The port's lock file is in sync
   and `rig/Dockerfile.new` uses `npm ci`.
4. The first scout (51447705164) never started: the fixed clock replaced `Date` with a subclass and Mongoose, which
   the application loads even on PostgreSQL, refused a schema type not named `Date`. `rig/clock.cjs` keeps the real
   `Date` behind a Proxy. Second scout 51449244859: 365/365, noise 0/342 (PREREG amendment 1).
5. The session read joins the user with the user's `deletedAt IS NULL` in the ON clause, so refreshing the token of a
   deleted user fails with 500. Added two requests before the port (PREREG amendment 2).
6. `prisma contract infer` on the original's database kept every TypeORM name through `map:` and the `timestamp(6)`
   columns, but wrote `` @default(sql`gen_random_uuid()`) `` for `file.id`, whose default is `uuid_generate_v4()`.
   Fixed by hand in `contract.prisma`. Rules `schema.01`, `schema.02`.
7. `prisma migration plan` writes every table's columns in alphabetical order; TypeORM's are in declaration order
   (foreign keys last). Diffing `information_schema.columns` of a fresh database against the original's showed only
   positions. Reordered them in `migration.ts`, recompiled it with `node`, `prisma migration check` passed, the diff
   was empty. Rule `schema.06`.
8. `npm install` stopped with ERESOLVE: `@prisma/orm-target-postgres` 8.0.1 wants `pg ^8.22.0`, the original pins
   8.20.0. Raised to 8.23.1. Rule `setup.01`.
9. CommonJS stays: `nodenext` module and resolution, `contract.json` imported without `with { type: 'json' }`, no
   `"type": "module"` in `package.json`. The seeds still run through `ts-node`. A planned `migration.ts` is ES module
   code; `migrations/package.json` says so, and the build recompiles it (`npm run migration:emit`, unchanged output).
   Rules `setup.02`, `setup.06`.
10. `__entity`: TypeORM's `@AfterLoad` hook set it on every loaded entity, nested ones included, never on objects the
    code builds. `setEntityName()` is now called on each row the repositories read. Rule `reads.05`.
11. Eager relations: every user read includes photo, role and status; a missing one is `null` because
    `transformJoins` sets `null` for a to-one join that found nothing. Rules `reads.01`, `reads.02`.
12. First local judge run on a macOS machine (the same config against two local servers): 341/363, 13 high findings, all
    `field-added` on PATCH `/users/:id` answers that changed nothing (`admin/update-08-fay-same-values` and the `{}`
    probes). TypeORM sets undefined nullable columns to `null` only after an INSERT or UPDATE, and `save()` sent no
    UPDATE. The port does both the same way. Rules `writes.01` to `writes.03`.
13. Soft delete written out: `deletedAt: null` in every read, `softDelete()` as one UPDATE of `deletedAt` and
    `updatedAt` from `CURRENT_TIMESTAMP` with no condition on `deletedAt`, `update()` (refresh) also without one.
    `updatedAt` everywhere comes from the database through `fns.raw` in the same UPDATE. Rules `reads.03`, `reads.04`,
    `writes.04` to `writes.06`.
14. Paging. The original pages with two queries (DISTINCT ids ordered by the sort and id, then the rows without ORDER
    BY), so a page lists users in table order. Second local run: 4 medium findings, all on the probe `limit=0`: TypeORM
    applies `take` only when truthy and then reads everything in one query, whose sequential scan keeps table order,
    while the port's `id IN (7 ids)` read came back in id order. The port now has the same two shapes. Third local
    run: 355/363, only 8 low findings from the local checkouts' different paths in the `ENOENT` message of
    `/files/<missing>` (the same path in both images). Rules `reads.06`, `reads.07`.
15. Hosted branch run 51513435511: 365/365 items, 0 findings, noise 0/342, the schema tables included. The build then
    gained `migration:emit` for the planted schema defects (`migrations/package.json`, unchanged ops); branch run
    51517652456 on the final port gave the same numbers.

## Turned into rules

<!-- The rule ids (as in mappings/ or checklists/) that these entries became, one per line: `routing.03: from entry 2`. -->

- `schema.01`, `schema.02`: from entry 6
- `schema.03`, `schema.04`, `schema.05`, `schema.07`, `schema.08`: from entry 6 (the inferred contract) and the schema tables of run 51517652456
- `schema.06`: from entry 7
- `setup.01`: from entry 8
- `setup.02`, `setup.06`: from entry 9
- `setup.03` to `setup.05`, `setup.07`: from entries 9 and 10
- `reads.01`, `reads.02`: from entry 11
- `reads.03`, `reads.04`: from entries 5 and 13
- `reads.05`: from entry 10
- `reads.06`, `reads.07`: from entry 14
- `reads.08`, `reads.09`: from the list requests (`admin/list-07` to `admin/list-10`)
- `writes.01` to `writes.03`: from entry 12
- `writes.04` to `writes.06`: from entry 13
- `writes.07`: from PREREG amendment 3
- `writes.08`: from `admin/delete-05-bob-register-again` (500 on both sides)
- `pre-port.04`: from entries 5 and 14 (both read off the original's query log)
- `pre-port.05`: from entry 4
- `pre-port.06`: from entry 7
- `per-unit.05`, `per-unit.06`: from entries 12 and 14

## Not turned into rules

- Entry 1 (the detector) and entry 2 (the choice of version) are decisions, not porting steps.
- The `ENOENT` path in a missing file's 404 body is the application's file driver, not the ORM.
