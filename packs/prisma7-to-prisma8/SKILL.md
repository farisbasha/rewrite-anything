---
name: rewrite-anything-prisma7-to-prisma8
description: Upgrade a Node backend from Prisma ORM 7 to Prisma 8 on PostgreSQL, keeping its schema, database and data, and check every response and database row against the Prisma 7 original with `rwa prove api`. Use when asked to upgrade, migrate or port a Prisma 7 service to Prisma 8.
---

# Prisma ORM 7 to Prisma 8

You upgrade the data layer of a running Node backend from Prisma ORM 7 to Prisma 8 (8.0.1, 22 Dec 2026), the way the
official guide "Prisma ORM 6 or 7 to 8 (PostgreSQL)" does it in one pass
(https://www.prisma.io/docs/guides/upgrade-prisma-orm/postgresql): Prisma 8 reads the unchanged `schema.prisma`, the
existing database is signed, Prisma 8 owns the migrations from then on (TypeScript migration files), and every query is
rewritten to the chained client. The routes, their status codes and their bodies stay as they are. The Prisma 7 build
keeps running as the reference; `rwa prove api` replays one corpus on both, compares status, headers and bodies, then
the database rows and the schema of both sides. A route is done when the same requests return the same answers and
leave the same rows.

The status comes from the proof ledger (see `proof/README.md`). One application so far: Prisma's own REST example
(`prisma/prisma-examples` `orm/express`, Express 5.1, Prisma 7.0.0, 9 endpoints, 2 models). PostgreSQL only: on MySQL,
MariaDB, SQLite and MongoDB Prisma 8 is Early Access.

## How to work

The rewrite-anything kernel (K1 to K10) applies: the proof decides, a person decides waivers.
Don't: edit the original, a tolerance or a waiver to get a pass (K2, K4).

If your `rwa` has the `next` command, run `rwa next`: it names the step and prints the rules of this pack for the unit
you port. Otherwise follow the method below.

1. **Inventory.** List every Prisma call and the request values that reach it. Check the "Not available" list of
   "Coming from Prisma ORM 7" first (`pre-port.03`): `$extends`, read replicas, run-time SQL strings for
   `$queryRawUnsafe` and `mode: 'insensitive'` have no direct Prisma 8 form.
2. **Run the original once** with its own Prisma 7 CLI on a fresh PostgreSQL (`migrate dev` or `migrate deploy`, then its
   seed), and send every request, the failing ones too: wrong types, `NaN` and fractional ids, negative `take`, unknown
   `orderBy`, `%` and `_` in searches. Write each answer down: Prisma 7 decided many of them (`keep.*`).
3. **Install and sign** (`setup.*`): the Prisma 8 packages with `pg@^8.22` in the same install, `prisma.config.ts` with
   `prisma7Schema(...)` and its capabilities, `contract emit`, `db sign` on each existing database, `migration plan --name
   init` once, `db migrate` (no operation), TypeScript settings for the runner you use. Deploy runs `db sign && db
   migrate` before the server.
4. **Rewrite the queries** (`query.*`): `whereUnique`/`where().first()`, nested writes as callbacks (none for an empty
   list), `connect` by primary key, `fns.add` for `increment`, `null` checks after `updateFirst`/`deleteFirst`, optional
   filters in `with()`, `contains` as an unescaped `like`.
5. **Keep what Prisma 7 did on its own** (`keep.*`): type checks on request values, `NaN` as `null`, fractions cut, the
   primary-key order when paginating, negative `take`.
6. **Compare.** `npx rewrite-anything prove api --config <config>` with a `db` section that reads the rows and the
   schema (`information_schema.columns`, `pg_indexes`, `pg_constraint`) of both sides, Prisma 8's own `prisma` schema
   and `_prisma_migrations` left out. Fix the port, never the original, one cause per run.
7. **Remove Prisma 7** (`done-when.03`) and keep the report, the board and the "Not covered" list with the port.

## Rules in this pack

Ids are short; the full id is `prisma7-to-prisma8/<id>`. Cite them in your mapping rows.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (4) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (5) |
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (5) |
| [mappings/behaviour-to-keep.md](mappings/behaviour-to-keep.md) | port, fix | data, validation | `keep.*` (6) |
| [mappings/queries.md](mappings/queries.md) | port, fix | data, query | `query.*` (11) |
| [mappings/setup.md](mappings/setup.md) | scaffold, port, fix | data | `setup.*` (8) |
