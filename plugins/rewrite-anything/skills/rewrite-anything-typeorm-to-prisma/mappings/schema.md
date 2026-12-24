---
when: phase=scaffold|port|fix, mode=api, area=data
level: must
check: rwa prove api
evidence: examples/api-typeorm-to-prisma/port/src/prisma/contract.prisma
---
# TypeORM entities and migrations to a Prisma ORM 8 contract and migration

Keep the database TypeORM's migration made: same tables, columns in the same order, the same constraint and index
names, defaults and foreign-key actions. Sample: `examples/api-typeorm-to-prisma/port/src/prisma/contract.prisma` and
`port/migrations/app/20261223T2159_init/migration.ts`; the proof compares the `public` schema of both databases
(columns with position, type, precision and default; indexes; constraints; extensions) after every run.

| id | TypeORM | Prisma ORM 8 port | Why |
|---|---|---|---|
| schema.01 | an existing TypeORM database | start from `prisma contract infer` on it, then correct the contract by hand | Infer keeps TypeORM's names through `map:`, `String(storage: varchar)` and `DateTime(storage: timestamp, precision: 6) @default(now())`, and marks the role and status relations `index: false`; it is a draft, not the answer (schema.02). |
| schema.02 | `@PrimaryGeneratedColumn('uuid')` (default `uuid_generate_v4()`, extension uuid-ossp) | `` Uuid @id(map: "PK_...") @default(sql`uuid_generate_v4()`) `` and `extension uuid-ossp {}` | `contract infer` wrote `gen_random_uuid()` for this column although the database says `uuid_generate_v4()`; seeded defect `uuid-default-gen-random`. |
| schema.03 | TypeORM's names: `PK_<hash>`, `UQ_<hash>`, `REL_<hash>` (one-to-one), `IDX_<hash>`, `FK_<hash>` | `map: "<TypeORM name>"` on every `@id`, `@unique`, `@@index` and `@relation` | Prisma's defaults (`user_pkey`, `user_email_key`, `session_userId_idx`) are another schema; seeded defect `prisma-default-names`. |
| schema.04 | `@ManyToOne` / `@OneToOne` with no `onDelete` (NO ACTION) | `@relation(...)` with no `onDelete`, and no `onDelete` in the planned migration | A cascade deletes sessions with their user and changes what a failed delete answers; seeded defect `session-fk-cascade`. |
| schema.05 | `@CreateDateColumn`, `@UpdateDateColumn`, `@DeleteDateColumn` (`timestamp`, 6 digits, `now()`) | `DateTime(storage: timestamp, precision: 6) @default(now())`, not `temporal.CreatedAt` / `temporal.UpdatedAt` | The temporal types are `timestamptz(3)` set from the application's clock: another column type and other values; seeded defect `created-at-from-application` (the `timestamptz(3)` column type could not be planted as one edit: DEFECTS.md). |
| schema.06 | the column order of TypeORM's migration (entity declaration order, foreign keys last) | reorder the columns in the planned `migration.ts`, recompile it (`node migrations/app/<dir>/migration.ts`), then `prisma migration check` | `prisma migration plan` writes each table's columns in alphabetical order, so `information_schema.columns.ordinal_position` (and `SELECT *`) differ. |
| schema.07 | `migration:run` (TypeORM CLI) at start, its `migrations` table in `public` | `prisma db migrate --yes` at start; the port has no `migrations` table, Prisma ORM keeps its records in the schema `prisma` | The proof leaves `public.migrations` and the schema `prisma` out of the comparison (PREREG); a port must not add tables to `public`. |
| schema.08 | `@Column({ default: 'email' })`, nullable `@Column({ type: String, nullable: true })` | `@default("email")`, `String(storage: varchar)?` | TypeORM's `String` column is `character varying` without a length. |

Calibrated: TypeORM 0.3.28 and Prisma ORM 8.0.1 on PostgreSQL 17; the schema tables matched in the branch run
51517652456 (all columns, indexes, constraints and the uuid-ossp extension).
