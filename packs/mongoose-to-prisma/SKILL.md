---
name: rewrite-anything-mongoose-to-prisma
description: Port the data layer of an Express (or other Node) backend from Mongoose to Prisma ORM on the same MongoDB, model by model, and check every response against the original with `rwa prove api`. Use when asked to rewrite, migrate or port a Mongoose service (or some of its models) to Prisma.
---

# Mongoose (MongoDB) to Prisma

You replace Mongoose with Prisma ORM in a running Node backend and keep MongoDB. The HTTP layer, auth and helpers stay
as they are; the models, queries and everything a Mongoose schema did on its own (casts, setters, validators, defaults,
hooks, timestamps, populate) become Prisma calls and plain code. The original keeps running as the reference; `rwa prove
api` replays one request corpus against both and compares status, headers, body and the permission matrix. A route is
done when the same requests return the same responses from both services.

The status comes from the proof ledger (see `proof/README.md`). One application so far: the RealWorld backend at its
last Mongoose commit (Express 4.13, Mongoose 4.4.10, 19 endpoints). There is no MongoDB database adapter in
rewrite-anything yet, so the proof compares answers, not the stored documents.

## How to work

The rewrite-anything kernel (K1 to K10) applies: the proof decides, a person decides waivers.
Don't: edit the original, a tolerance or a waiver to get a pass (K2, K4).

If your `rwa` has the `next` command, run `rwa next`: it names the step and prints the rules of this pack for the unit
you port. Otherwise follow the method below.

1. **Inventory.** Read every `mongoose.Schema`: path types, `lowercase`/`trim`, `required`, `match`, `enum`, `default`,
   `unique`, plugins (mongoose-unique-validator), `timestamps`, `pre`/`post` hooks, methods. Then every query: `populate`,
   `sort`, `limit`, `skip`, `distinct`, `count`, `findById`. List the promise chains without `.catch` (`pre-port.*`).
2. **Run the original once** from its pinned commit with its own MongoDB, on a server version its Mongoose supports
   (Mongoose 4 needs MongoDB 3.4 or older for array pushes, `schema.10`). Send a request for every route, then the
   failing ones: no body, a wrong type, an object where a string goes, a duplicate, a negative `limit`, an invalid id.
   Write down every status and body.
3. **Scaffold the Prisma schema** on the same collections (`schema.*`): `@@map` to the Mongoose collection name,
   `@db.ObjectId`, optional fields, `Float` for Number, `@unique` with `prisma db push`, Prisma 6.19 on a replica set.
   Pin the exact versions (`prisma` and `@prisma/client` 6.19.3): a plain `npm i prisma` installs Prisma 8 since
   22 Dec 2026, and Prisma 8's MongoDB support is Early Access (`schema.08`).
4. **Port the documents** (`documents.*`): casts and setters on assignment, validators with the original's messages on
   every save, defaults, `pre('validate')` hooks, timestamps by the original's rules, reads that keep a missing field
   missing, saves that write only what changed.
5. **Port the queries** (`query.*`) and keep the odd parts (`keep.*`): populate as explicit queries, the old driver's
   `limit`/`skip` arithmetic, natural order where the original had no sort, the old server's `distinct` order.
6. **Compare.** `npx rewrite-anything prove api --config <config>`. Use `--no-probes --noise-runs 0` for a fast loop and
   the full run for the proof. Fix NEW, never OLD, one cause per run.
7. **Report.** Keep the report, the board and the logs with the port. Say what the corpus does not reach, and that the
   stored documents were not compared.

## Rules in this pack

Ids are short; the full id is `mongoose-to-prisma/<id>`. Cite them in your mapping rows.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (5) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (8) |
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (8) |
| [mappings/behaviour-to-keep.md](mappings/behaviour-to-keep.md) | port, fix | all | `keep.*` (6) |
| [mappings/documents.md](mappings/documents.md) | port, fix | data, validation | `documents.*` (13) |
| [mappings/queries.md](mappings/queries.md) | port, fix | data, query | `query.*` (11) |
| [mappings/schema.md](mappings/schema.md) | scaffold, port, fix | data | `schema.*` (10) |
