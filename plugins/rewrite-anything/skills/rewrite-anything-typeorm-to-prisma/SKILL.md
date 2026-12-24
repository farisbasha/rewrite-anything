---
name: rewrite-anything-typeorm-to-prisma
description: Port the data layer of a NestJS (or other Node) backend from TypeORM to Prisma ORM 8 on the same PostgreSQL database and schema, repository by repository, and check every response and the database rows and schema against the original with `rwa prove api`. Use when asked to rewrite, migrate or port a TypeORM service (or some of its repositories) to Prisma.
---

# TypeORM to Prisma ORM 8

You replace TypeORM with Prisma ORM 8 in a running Node backend and keep the database: same engine, same tables,
columns in the same order, the same constraint and index names, defaults and foreign-key actions. Controllers,
services, DTOs and auth stay as they are; the entities become a Prisma contract and plain classes, and everything
TypeORM did on its own (eager relations, soft-delete filters, `@AfterLoad` hooks, `save()` answers and skipped
updates, database timestamps, paging in two queries) becomes explicit code in the repositories. The original keeps
running as the reference; `rwa prove api` replays one request corpus against both and compares status, headers, body,
the permission matrix and the database after the run (rows, schema, timestamps). A repository is done when the same
requests return the same responses and leave the same rows.

The status comes from the proof ledger (see `proof/README.md`). One application so far: the relational variant of
brocoders/nestjs-boilerplate (NestJS 11, TypeORM 0.3.28, PostgreSQL; auth, users, sessions, files).

## How to work

The rewrite-anything kernel (K1 to K10) applies: the proof decides, a person decides waivers.
Don't: edit the original, a tolerance or a waiver to get a pass (K2, K4).

If your `rwa` has the `next` command, run `rwa next`: it names the step and prints the rules of this pack for the unit
you port. Otherwise follow the method below.

1. **Inventory** (`pre-port.*`). Every entity: table, columns, generated and date columns, `@DeleteDateColumn`,
   relations with `eager`, `onDelete` and join columns, listeners (`@AfterLoad`, `@BeforeInsert`). Every repository
   call: `find`/`findOne` options (`where`, `order`, `skip`, `take`, `relations`), `save`, `update`, `softDelete`,
   `delete`, query builders, raw queries, transactions.
2. **Run the original once** with TypeORM's query log on and serve every route, then the failing ones. The log is the
   specification: the two paging queries, the `RETURNING` lists, which statements carry `"deletedAt" IS NULL` (also
   inside a JOIN's ON clause) and which do not. Run the proof with the original on both sides before the port.
3. **Write the contract and the migration** (`schema.*`, `setup.*`). Start from `prisma contract infer` on the
   original's database, correct what it got wrong (uuid default), keep every TypeORM name through `map:`, keep
   `timestamp(6)` with `now()`. Plan the migration, put the columns back in TypeORM's order, recompile it and run
   `prisma migration check`. Keep a CommonJS app CommonJS (`nodenext`).
4. **Port the reads** (`reads.*`): `include()` every eager relation and set a missing one to `null`, add the
   soft-delete filter to every read, call the `@AfterLoad` hook on rows read from the database, keep TypeORM's query
   shapes for paging so PostgreSQL returns rows in the same order.
5. **Port the writes** (`writes.*`): answer with the saved object as TypeORM did, fill nullable columns with `null`
   only after a write, skip updates that change nothing, set `updatedAt` from `CURRENT_TIMESTAMP` in the same UPDATE,
   write `softDelete()` and `update()` without a soft-delete condition.
6. **Compare.** `npx rewrite-anything prove api --config <config>` with the database tables on (rows, schema,
   timestamps; the sample config has them). Use `--no-probes --noise-runs 0` for a fast loop and the full run for the
   proof; the probes found `limit=0` here. Fix NEW, never OLD, one cause per run.
7. **Report.** Keep the report, the board and the logs with the port. Say what the corpus does not reach.

## Rules in this pack

Ids are short; the full id is `typeorm-to-prisma/<id>`. Cite them in your mapping rows. Every file below starts with
front matter (`when`, `level`, `check`, `evidence`) and every rule has an id; see `docs/rules/STYLE.md`.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (5) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (6) |
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (6) |
| [mappings/reads.md](mappings/reads.md) | port, fix | data | `reads.*` (9) |
| [mappings/schema.md](mappings/schema.md) | scaffold, port, fix | data | `schema.*` (8) |
| [mappings/setup.md](mappings/setup.md) | scaffold, port | data | `setup.*` (7) |
| [mappings/writes.md](mappings/writes.md) | port, fix | data | `writes.*` (8) |

## Not covered by this pack yet

Transactions (`manager.transaction`, `@Transactional`), cascades on relations, lazy relations, listeners other than
`@AfterLoad`, query builders and `Repository.query`, naming strategies, native enums, many-to-many join tables, MySQL
and SQLite, and Prisma ORM 8's own features beyond what the port needed: the sample application uses none of them, so
no rule here is backed by a run. Add them with a second sample that has them.
