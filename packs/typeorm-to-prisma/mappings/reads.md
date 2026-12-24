---
when: phase=port|fix, mode=api, area=data
level: must
check: rwa prove api
evidence: examples/api-typeorm-to-prisma/port/src/users/infrastructure/persistence/relational/repositories/user.repository.ts
---
# TypeORM reads to Prisma ORM 8 reads

What TypeORM's `find`, `findOne` and the entity loader did without being asked, written out. Sample: the three
repositories and `entities/user-row.ts` under `examples/api-typeorm-to-prisma/port/src/*/infrastructure/persistence/relational/`.

| id | TypeORM | Prisma ORM 8 port | Why |
|---|---|---|---|
| reads.01 | `@ManyToOne(..., { eager: true })`, `@OneToOne(..., { eager: true })` | `.include('<relation>')` on every read of the entity, nested relations included | Eager relations were in every answer; seeded defect `eager-relations-lost`. |
| reads.02 | a joined to-one relation that finds no row | set the property to `null` | TypeORM's `RawSqlResultsToEntityTransformer.transformJoins` sets `null`, so the answer has `"role": null`, not a missing key. |
| reads.03 | `@DeleteDateColumn` on the entity | `.where({ deletedAt: null })` on every `find`/`findOne`/`count` of it | Prisma ORM has no soft delete; a lost filter logs in or finds deleted users; seeded defect `find-by-email-reads-deleted`. |
| reads.04 | an eager relation to a soft-deletable entity | read the related row with its own `deletedAt: null` condition, and `null` when it is deleted | TypeORM put the condition in the join's ON clause: the session of a deleted user comes back with no user (refresh answers 500, not 401); seeded defect `session-user-without-deleted-filter`. |
| reads.05 | `@AfterLoad() setEntityName()` (`__entity` on every loaded entity, nested ones included) | call it on each row read from the database, never on objects the code builds | `"role": {"id": 2, "name": "User", "__entity": "RoleEntity"}` is in every user answer, `{"id": 2}` in a create answer; seeded defect `entity-marker-lost`. |
| reads.06 | `find({ skip, take })` with eager relations | two reads: the ids of the page (`orderBy([...sort, id asc]).offset().limit().select('id')`), then the rows `where id in (...)` ordered by the sort only | TypeORM's DISTINCT id query and second query; without a sort the page comes in the order PostgreSQL returns it, which updates change; seeded defect `list-sorted-by-id`. |
| reads.07 | `skip` / `take` that are 0 | apply each only when truthy; with neither, one read with no limit | `limit=0` listed every user in the original; seeded defect `limit-zero-lists-none`. |
| reads.08 | `where: { role: [{ id: 1 }, { id: 2 }] }` (an array is OR) | `.where((u) => u.roleId.in(ids))` in the id read | Seeded defect `role-filter-ignored`. |
| reads.09 | `order: { [field]: 'ASC' \| 'DESC' }` from the query string | a fixed set of sortable columns, `u[field].asc()` / `.desc()` | Prisma's `orderBy` takes a callback per column; an unknown field must fail (500), as in TypeORM. |

Calibrated: TypeORM 0.3.28, Prisma ORM 8.0.1, PostgreSQL 17. Prisma ORM's `include()` reads to-one relations with
correlated subqueries and adds no ORDER BY (PostgreSQL statement log on a local machine), so reads.06 keeps the table order.
