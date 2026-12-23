---
name: rewrite-anything-sequelize-to-drizzle
description: Port the data layer of an Express (or other Node) backend from Sequelize to Drizzle ORM on the same Postgres database and schema, model by model, and check every response and the database rows against the original with `rwa prove api`. Use when asked to rewrite, migrate or port a Sequelize service (or some of its models) to Drizzle.
---

# Sequelize to Drizzle ORM

You replace Sequelize with Drizzle ORM in a running Node backend and keep the database: same engine, same tables, same
columns, keys and foreign-key actions. The HTTP layer, auth and helpers stay as they are; the models become Drizzle
tables, and everything Sequelize did on its own (eager includes, `toJSON` overrides, association getters and adders,
timestamps, type checks on save, inline WHERE literals, error texts) becomes explicit code. The original keeps running
as the reference; `rwa prove api` replays one request corpus against both and compares status, headers, body, the
permission matrix and the database after the run (rows, schema, timestamps). A route is done when the same requests
return the same responses and leave the same rows.

The status comes from the proof ledger (see `proof/README.md`). One application so far: the RealWorld backend of
TonyMckes/conduit-realworld-example-app (Express 5, Sequelize 6.37, Postgres, 19 endpoints).

## How to work

The rewrite-anything kernel (K1 to K10) applies: the proof decides, a person decides waivers.
Don't: edit the original, a tolerance or a waiver to get a pass (K2, K4).

If your `rwa` has the `next` command, run `rwa next`: it names the step and prints the rules of this pack for the unit
you port. Otherwise follow the method below.

1. **Inventory** (`pre-port.*`). Every model: table name, attributes, `timestamps`, `paranoid`, `underscored`, scopes,
   hooks, validations, `toJSON`. Every association with `foreignKey`, `as`, `through`, `onDelete`. Every call that
   reads or writes through an association (`getX`, `hasX`, `countX`, `addX`, `removeX`, `setX`, `include`).
2. **Run the original once** with SQL logging on (`logging: console.log`) and dump its schema after `sync()`. Send a
   request for every route, then the failing ones: no body, a number or an array where a string goes, an unknown id,
   a non-numeric limit. The query log and the 500 bodies are the specification.
3. **Write the Drizzle schema and its migration** (`schema.*`): the original's table and column names, `varchar(255)`
   for STRING, timestamps with time zone, join tables with composite keys, foreign keys with the original's names and
   actions. Create it at start with `migrate()`, as `sync()` did.
4. **Port the reads** (`query.*`): write every include out as a join, select only what the include selected, keep
   the absence of ORDER BY, keep Sequelize's limit and count arithmetic, and write WHERE values from requests inline
   the way Sequelize does. Use the query builder; use `sql` only where the SQL shape decides the answer.
5. **Port the writes** (`write.*`): a JavaScript Date for timestamps, `updatedAt` on every save that changes
   something, only the changed attributes, Sequelize's string check before the query, look-then-insert for
   association adds, no transaction the original did not have.
6. **Keep the errors** (`errors.*`): unwrap Drizzle's `DrizzleQueryError`, and "Validation error" for a unique
   violation.
7. **Compare.** `npx rewrite-anything prove api --config <config>` with the database tables on (rows, schema, foreign
   keys, timestamps; the sample config has them). Use `--no-probes --noise-runs 0` for a fast loop and the full run for
   the proof. Fix NEW, never OLD, one cause per run.
8. **Report.** Keep the report, the board and the logs with the port. Say what the corpus does not reach.

## Rules in this pack

Ids are short; the full id is `sequelize-to-drizzle/<id>`. Cite them in your mapping rows.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (5) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (8) |
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (7) |
| [mappings/errors.md](mappings/errors.md) | port, fix | errors | `errors.*` (3) |
| [mappings/queries.md](mappings/queries.md) | port, fix | data, query | `query.*` (9) |
| [mappings/schema.md](mappings/schema.md) | scaffold, port, fix | data | `schema.*` (8) |
| [mappings/writes.md](mappings/writes.md) | port, fix | data | `write.*` (9) |

## Not covered by this pack yet

Sequelize hooks, default and named scopes, `paranoid` soft delete, `underscored` naming, model validations beyond the
string check, transactions and MySQL or SQLite: the sample application uses none of them, so no rule here is backed
by a run. Add them with a second sample that has them.
