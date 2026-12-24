# Planted defects

Sixteen realistic TypeORM to Prisma ORM 8 porting mistakes, 14 of them written and predicted in [PREREG.md](PREREG.md)
before the port, planted one at a time with the shared runner (`examples/api-typeorm-to-prisma/rig/mutants.json`) on the
final port and the full corpus, probes included. Scored from hosted run
[51517996418](https://github.com/farisbasha/rewrite-anything/actions/runs/51517996418) (workflow "API seeded defects
(hosted)", `--noise-runs 0` per defect, port and rig at commit a9c19aa1, 24 Dec 2026): **15 of 16 caught**, no
unexpected result. The unmodified port, run first, had no finding (`baseline-unmodified: clean`).

- `refresh-skips-deleted-session` was predicted missed and is missed, for the reason given.
- The 15 others were expected caught (13 in PREREG, 2 added with the port) and are caught. `created-at-from-application` and `updated-at-not-set` are
  caught only by the timestamps table; `session-fk-cascade`, `prisma-default-names` and `uuid-default-gen-random` only
  by the schema tables; `hard-delete` by the users table and by the admin delete, which then fails on the session
  foreign key (500 against 204).
- Mechanisms other than predicted: `eager-relations-lost` is caught first through the database (a user whose `status`
  is missing cannot log in, so its sessions are never written) and then in every user answer; `no-op-update-writes` is
  caught through the PATCH answers (the write sets the undefined columns to `null`, so `email` and `socialId` appear),
  not through the timestamps table or a later list; `limit-zero-lists-none` (added with the port) through the `limit=0`
  probe.
- `session-user-without-deleted-filter` and `limit-zero-lists-none` were added with the port, from PORT-LOG entries 5
  and 14.

Not planted: the pre-registered "date columns as `timestamptz(3)`". In the first defect run (51514650549) the single
edit in `migration.ts` made the port refuse to start (Prisma ORM's `MIGRATION.SCHEMA_VERIFY_FAILED`: the migrated
schema differs from the migration's destination contract). A port with `temporal.*` types in its contract would plan a
consistent migration and start, so this mistake is untested here (PREREG amendment 4, "Not covered" in README.md). The
same run could not build two other patches (`eager-relations-lost` and `updated-at-not-set` as first written did not
compile); they were rewritten before this scored run (amendment 4). The schema defects work because the sample's build
recompiles the planned migration (`npm run migration:emit` in `prebuild`), so one edit in `migration.ts` changes the
operations Prisma applies.

No patch was changed after the scored run.

| Id | Defect | Where | Expected finding | Result | Why missed |
|---|---|---|---|---|---|
| `eager-relations-lost` | users come back without their role and status (the eager relations TypeORM loaded on every find are not loaded) | `port/src/users/infrastructure/persistence/relational/entities/user-row.ts` | a finding; seen: sessions: 1 row(s) stored by typeorm are not stored by prisma after the same requests; 164 findings | caught |  |
| `entity-marker-lost` | rows read from the database do not get `__entity` (TypeORM's @AfterLoad hook not carried over) | `port/src/users/infrastructure/persistence/relational/entities/user-row.ts` | a finding; seen: GET /api/v1/users/2: prisma omits field(s) `role.__entity`, `status.__entity` that typeorm returns; 55 findings | caught |  |
| `find-by-email-reads-deleted` | findByEmail does not leave soft-deleted users out | `port/src/users/infrastructure/persistence/relational/repositories/user.repository.ts` | a finding; seen: POST /api/v1/auth/email/login returns 200 on prisma; typeorm returns 422; 8 findings | caught |  |
| `hard-delete` | removing a user deletes the row instead of setting deletedAt (softDelete turned into delete) | `port/src/users/infrastructure/persistence/relational/repositories/user.repository.ts` | a finding; seen: users: 2 row(s) stored by prisma that typeorm does not store; 45 findings | caught |  |
| `created-at-from-application` | createdAt and updatedAt of a new user written by the application (new Date()) instead of the database default now() | `port/src/users/infrastructure/persistence/relational/repositories/user.repository.ts` | a finding; seen: timestamps.before_db_start: stored value differs for 1 row(s), e.g. {table=user}: "0" vs "7"; 3 findings | caught |  |
| `updated-at-not-set` | an update of a user does not set updatedAt | `port/src/users/infrastructure/persistence/relational/repositories/user.repository.ts` | a finding; seen: timestamps.updated_after_created: stored value differs for 1 row(s), e.g. {table=user}: "5" vs "2"; 1 finding | caught |  |
| `no-op-update-writes` | an update that changes nothing still writes the row (TypeORM's save() sent no UPDATE then) | `port/src/users/infrastructure/persistence/relational/repositories/user.repository.ts` | a finding; seen: PATCH /api/v1/users/8: prisma adds field(s) `email`, `socialId` that typeorm does not return (possible data exposure); 18 findings | caught |  |
| `create-answer-re-read` | the answer of an admin create is the user read back from the database instead of the saved object | `port/src/users/infrastructure/persistence/relational/repositories/user.repository.ts` | a finding; seen: POST /api/v1/users: prisma adds field(s) `role.__entity`, `role.name`, `status.__entity`, `status.name` that typeorm does not return; 3 findings | caught |  |
| `session-fk-cascade` | the foreign key session.userId is ON DELETE CASCADE where TypeORM made NO ACTION | `port/migrations/app/20261223T2159_init/migration.ts` | a finding; seen: schema_constraints.def: stored value differs for 1 row(s), e.g. {conname=FK_3d2f174ef04fb312fdebd0ddc53}: "FOREIGN KEY (\"userId\") REFERENCES \"user\…; 1 finding | caught |  |
| `prisma-default-names` | the unique constraint on user.email gets Prisma's default name (user_email_key) instead of TypeORM's (UQ_...) | `port/migrations/app/20261223T2159_init/migration.ts` | a finding; seen: schema_constraints: 1 row(s) stored by prisma that typeorm does not store; 4 findings | caught |  |
| `uuid-default-gen-random` | file.id defaults to gen_random_uuid() (what `prisma contract infer` wrote for this database) instead of uuid_generate_v4() | `port/migrations/app/20261223T2159_init/migration.ts` | a finding; seen: schema_columns.column_default: stored value differs for 1 row(s), e.g. {table=file, column=id}: "uuid_generate_v4()" vs "gen_random_uuid()"; 1 finding | caught |  |
| `list-sorted-by-id` | the rows of a users page are ordered by id, an ORDER BY the original's page read does not have | `port/src/users/infrastructure/persistence/relational/repositories/user.repository.ts` | a finding; seen: GET /api/v1/users: type of `data[3].firstName`, `data[4].firstName` differs; 11 findings | caught |  |
| `role-filter-ignored` | the role filter of the users list is ignored | `port/src/users/infrastructure/persistence/relational/repositories/user.repository.ts` | a finding; seen: GET /api/v1/users: prisma adds field(s) `data[1]`, `data[2]`, `data[3]`, `data[4]`, `data[5]` that typeorm does not return; 4 findings | caught |  |
| `refresh-skips-deleted-session` | the refresh UPDATE leaves soft-deleted sessions alone (TypeORM's update() rotated their hash too) | `port/src/session/infrastructure/persistence/relational/repositories/session.repository.ts` | none (predicted miss) | missed | Predicted missed. A logged-out session answers 401 on both sides whether or not its hash changed, and the hash is random, so the sessions table compares totals and deleted counts, not hashes. |
| `session-user-without-deleted-filter` | the user of a session is read without the user's soft-delete condition (TypeORM put it in the join) | `port/src/session/infrastructure/persistence/relational/repositories/session.repository.ts` | a finding; seen: POST /api/v1/auth/refresh returns 401 on prisma; typeorm returns 500; 2 findings | caught |  |
| `limit-zero-lists-none` | `limit=0` lists no users (TypeORM applied take only when it was truthy, so it listed them all) | `port/src/users/infrastructure/persistence/relational/repositories/user.repository.ts` | a finding; seen: GET /api/v1/users (limit=0): prisma omits field(s) `data[0]`, `data[1]`, `data[2]`, `data[3]`, `data[4]`, `data[5]` (+1) that typeorm returns; 2 findings | caught |  |

How it ran: hosted run 51517996418, `node scripts/api-proof/mutants.mjs examples/api-typeorm-to-prisma --rwa-args
"--noise-runs 0"` on a GitHub-hosted ubuntu runner, 24 Dec 2026.
