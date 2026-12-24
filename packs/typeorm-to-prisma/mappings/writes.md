---
when: phase=port|fix, mode=api, area=data
level: must
check: rwa prove api
evidence: examples/api-typeorm-to-prisma/port/src/users/infrastructure/persistence/relational/repositories/user.repository.ts
---
# TypeORM writes to Prisma ORM 8 writes

`save()`, `update()` and `softDelete()` each did more and less than their names say. Sample:
`examples/api-typeorm-to-prisma/port/src/users/.../repositories/user.repository.ts` and
`src/session/.../repositories/session.repository.ts`.

| id | TypeORM | Prisma ORM 8 port | Why |
|---|---|---|---|
| writes.01 | `save(create(obj))` of a new row: INSERT of the defined values, `RETURNING id, <defaults>, createdAt, updatedAt, deletedAt` | `Model.create()` with the defined values only; answer with the saved object plus those returned values | The answer is not a fresh read: a relation given by id stays `{ "id": 2 }` without name or `__entity`; seeded defect `create-answer-re-read`. |
| writes.02 | after an INSERT or UPDATE, nullable columns left `undefined` become `null` on the object (`SubjectExecutor`) | set them to `null` after a write, and only then | The admin PATCH answer has `"email": null` for a field it did not send; after an update that changed nothing the key is absent. |
| writes.03 | `save()` of a loaded row: compares with the stored row and writes nothing when nothing changed | compute the changed columns yourself; skip the write when there are none | An UPDATE that changes nothing still moves `updatedAt` and the row's place in the table; seeded defect `no-op-update-writes`. |
| writes.04 | `@UpdateDateColumn`: `"updatedAt" = CURRENT_TIMESTAMP` in the same UPDATE, from the database clock | `` updateFirst((_u, { fns }) => ({ ...changes, updatedAt: fns.raw`CURRENT_TIMESTAMP`.returns('pg/timestamp-date@1') })) `` | One statement, database time, microseconds; seeded defect `updated-at-not-set`. |
| writes.05 | `softDelete(criteria)`: `SET "deletedAt" = CURRENT_TIMESTAMP, "updatedAt" = CURRENT_TIMESTAMP`, no `deletedAt IS NULL` condition | `updateAll()` of both columns with `` fns.raw`CURRENT_TIMESTAMP` `` | Both columns equal, and deleting twice moves them again; a hard delete is another table and fails on the session foreign key; seeded defect `hard-delete`. |
| writes.06 | `update(criteria, values)` (no soft-delete condition, `updatedAt` set) | `updateAndCount()` with the same criteria, no `deletedAt` filter | TypeORM rotated the hash of a logged-out session too; the proof cannot see it (seeded defect `refresh-skips-deleted-session`, a pre-registered miss). |
| writes.07 | each `save()` in `START TRANSACTION` ... `COMMIT` | one statement per write, no `db.transaction()` | Nothing in the application asked for a transaction; the single statement leaves the same rows. |
| writes.08 | a unique violation (re-registering a soft-deleted email) | let it throw | The original answers 500 and the serial id is consumed; the port must attempt the INSERT too. |

Calibrated: TypeORM 0.3.28 (`persistence/SubjectExecutor.js`, `query-builder/transformer/PlainObjectToNewEntityTransformer.js`)
and Prisma ORM 8.0.1 on PostgreSQL 17; the timestamps and row tables matched in run 51513435511.
