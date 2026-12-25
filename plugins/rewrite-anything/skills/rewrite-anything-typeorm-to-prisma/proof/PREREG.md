# Pre-registration: typeorm-to-prisma

Write this file before any port file exists and commit it on its own: `rwa pack done typeorm-to-prisma` checks that its commit
comes before the first port commit. After the port starts, never edit a section above "Amendments": add an amendment
instead. Cards: `harness/contrib/pack/1-original.md` and `harness/contrib/pack/2-prereg.md`.

## Application

<!-- The original application, as it is upstream. Keep every line. -->

- Repository: https://github.com/brocoders/nestjs-boilerplate (its relational variant: `DATABASE_TYPE=postgres`)
- Commit: 9620f159eefe38f47747d02ab162852367c5472c (8 Aug 2026, the head of the default branch `main` on 24 Dec 2026)
- Licence: MIT, `LICENSE` at the repository root at that commit (GitHub reports `MIT`).
- What it is and who uses it: the most starred NestJS starter on TypeORM and PostgreSQL, 4,438 stars and 958 forks on
  24 Dec 2026; the sample named in `packs/wanted.yaml` (hhsadiq/realworld-nestjs-medium-blog, 5 stars) is built on it.
  Stack at the pin: NestJS 11.1.18, TypeORM 0.3.28 with `@nestjs/typeorm` 11.0.1, `pg` 8.20.0, bcryptjs 3.0.3,
  class-transformer 0.5.1, TypeScript 5.9.3, nodemailer 8.0.2; the schema comes from one committed TypeORM migration
  (`src/database/migrations/1715028537217-CreateUser.ts`), the roles, statuses and two users from its TypeORM seeds.
- Size: 26 routes under `/api/v1`: email register, login, confirm, confirm new email, forgot and reset password, me
  (read, update, delete), refresh, logout; users for admins (create, list with filters, sort and pages, read, update,
  delete); file upload and file read (local driver); four social logins (Google, Facebook, Apple, Twitter). Six tables:
  `user`, `session`, `file`, `role`, `status` and TypeORM's own `migrations`. TypeORM features in reach: eager
  relations (`user.role`, `user.status`, `user.photo`, `session.user`), `@CreateDateColumn`, `@UpdateDateColumn`,
  `@DeleteDateColumn` with `softDelete` and the automatic `deletedAt IS NULL` filter, `save()` of a merged entity, an
  `@AfterLoad` hook that adds `__entity` to every loaded entity, `In`/`Not` filters, `skip`/`take` paging.
- Candidates you looked at and why you did not use them:
  - lujakob/nestjs-realworld-example-app (3,357 stars): a RealWorld backend, so the shared corpora would apply, but it
    has no LICENSE file (only `"license": "ISC"` in `package.json`), runs on MySQL only (the `mysql` driver, no `pg`), is
    pinned to NestJS 7, TypeScript 3.8 and TypeORM 0.2.24 from 2020, and uses none of soft delete, date columns,
    cascades or eager relations except one; its `prisma` branch is a Prisma 2 port by the author.
  - NarHakobyan/awesome-nest-boilerplate (MIT, 2,823 stars, TypeORM 0.3.20 on PostgreSQL): native enums, a snake-case
    naming strategy, cascades and `@Transactional()`, but ESM with Vite, Node 25 or newer, RS256 keys, CQRS and i18n
    around 11 endpoints; the next candidate for a second application of this pack.
  - hhsadiq/realworld-nestjs-medium-blog (MIT, 5 stars): this boilerplate plus RealWorld routes under `/api/v1` and
    biometrics, Sentry and sessions; too small a user base to stand for the pair, and its upstream is the original.
  - mutoe/nestjs-realworld-example-app (MIT, 44 stars): only the user module exists.
  - mkosir/typeorm-express-typescript (463 stars), Ho-s/NestJS-GraphQL-TypeORM-PostgresQL (110 stars): smaller, and
    the second is GraphQL.

## Proof kind and setup

- Kind: api (card `harness/contrib/pack-api.md`), with the database rows and the schema of both sides compared on the
  same engine.
- Target: Prisma ORM 8.0.1 (`prisma` and `@prisma/orm-postgres` 8.0.1 with the platform packages its release page
  lists), PostgreSQL. Why 8 and not 7: Prisma's "Release status" page (https://www.prisma.io/docs/orm/release-status,
  read 24 Dec 2026) calls Prisma ORM 8 "the current version", published 22 December 2026, with the PostgreSQL library
  Generally Available; Prisma ORM 7 gets fixes until 22 June 2028 but `npm install prisma` now installs 8, so a team
  leaving TypeORM today starts on 8. Every query shape this original uses has a Prisma 8 form ("Coming from Prisma ORM
  7", read 24 Dec 2026): `in` / `not` filters, `orderBy`, `limit` / `offset`, `include`, `updateFirst`, counts, raw
  SQL through `db.raw.sql`, `db.transaction`; soft delete is "not available" as a feature and is written as a
  `deletedAt` filter, which is what a port has to do anyway. The release is two days old; anything it lacks is written
  in `proof/PORT-LOG.md`.
- Original: built from the pinned commit with `npm install` (its `package-lock.json` is out of step with its
  `package.json`: `npm ci` stops with "Missing: gcp-metadata@7.0.1 from lock file"; the project's own e2e Dockerfile
  runs `npm install` too, so the versions inside its ranges are the ones the build resolves; the stack probes record
  them), `npm run build`, then at start exactly the order of its `startup.relational.ci.sh`: `npm run migration:run`,
  `npm run seed:run:relational`, `node dist/main`. Node 24.14.1 (the version of its own CI images; Prisma 8 needs 24.11
  or newer on the 24 line, so the same Node runs both sides). Environment: its `env-example-relational` with the
  database, mail host and port set for the rig, `FILE_DRIVER=local`, `TZ=UTC`. No source change.
- Database, both sides: an own PostgreSQL 17 per side (data on tmpfs, fresh on every reset). The original makes its
  tables with its TypeORM migration; the port makes its own with Prisma's migration (planned from its contract with
  `prisma migration plan`, applied with `prisma db migrate` at start) on the same empty database. Prisma keeps its
  bookkeeping in the schema `prisma`, TypeORM in the table `public.migrations`; both are left out of every compared
  table, the same way on both sides.
- Mail: an own MailDev per side (`maildev/maildev`, pinned) receives the confirmation and reset mails; mail contents are
  not compared.
- Clock: both servers run with `Date` fixed to one instant (`rig/clock.cjs` through `NODE_OPTIONS=--require`, the
  pattern of `examples/api-nuxt2-to-nuxt3`), because the login answer carries `tokenExpires`, an epoch number made from
  `Date.now()` that the comparator does not mask under that key. PostgreSQL's own clock (`now()`) is not fixed, so a
  time written by the application and a time written by the database stay apart in the timestamps table.
- Port: the same NestJS application with the same controllers, services, DTOs, guards, mail and file code; what changes
  is the persistence layer: the repositories under `infrastructure/persistence/relational/` (users, sessions, files),
  the TypeORM entities, mappers, data source, migration and seeds become a Prisma contract, a Prisma migration, Prisma
  repositories and a Prisma seed. The document (Mongoose) variant of the boilerplate is left as it is and not run.
- No random seed: ids, tokens and timestamps are masked by the comparator (timestamps keep their shape); file names are
  random and are captured from the upload answer, so both sides' names are replaced by the same variable.
- Accounts: the two seeded users (`admin@example.com` as Admin, `john.doe@example.com` as User, password `secret`) and
  the users the corpus registers. The email confirmation link is a JWT signed with the rig's
  `AUTH_CONFIRM_EMAIL_SECRET`; the corpus sends one made for user id 3 (the first user it registers), expiring in 2099,
  so the confirmation path runs without reading a mail.

## What will be compared

<!-- One row per request group (api) or per state (web, app). At least three rows. Errors, empty lists and signed-out
states count: they are where ports differ. -->

The corpus is this proof's own requests in `examples/api-typeorm-to-prisma/typeorm-vs-prisma.api.json`, the generated
probes and the access matrix. The RealWorld corpora of the other backend proofs do not apply to this application.

| Id | Request or state | How it is reached | Why it matters |
|---|---|---|---|
| register | register valid users, a mixed-case email, extra fields (`role`), a duplicate email, invalid email, short password, missing names, empty body | `auth/register-*` | `findByEmail` before the insert, the unique email, the eager `role` and `status` set by id |
| login | admin, user, an inactive (unconfirmed) user, wrong password, unknown email, upper-case email, a soft-deleted user | `auth/login-*` | the user answer with eager `role` / `status` and their `__entity` marker, the `deletedAt IS NULL` filter |
| confirm | the pre-made confirmation token, the same again, a garbage token | `auth/confirm-*` | `findById`, `update` of a merged entity, status change |
| me | read, update names, update with nothing, change password (missing, wrong and right old password), change email to a taken one, set and clear the photo, delete me, read me after the delete | `auth/me-*` | `save()` of a merged entity: which columns are written and what the answer holds; soft delete of the user |
| sessions | refresh, refresh with the rotated token, logout, refresh after logout, me after logout | `auth/refresh-*`, `auth/logout-*` | `update` by id and hash (TypeORM's `update` ignores soft-deleted rows' filter, `findOne` does not), `softDelete` of a session |
| password mail | forgot password for a known and an unknown email, reset with a garbage hash | `auth/forgot-*`, `auth/reset-*` | `findByEmail`, the 422 texts |
| files | upload an image, upload without a file, read the uploaded file, read an unknown file, use the file as a user's photo, an unknown photo id | `files/*`, `admin/*photo*` | the `file` table with its uuid key, the eager `photo` relation |
| users list | first page, a page size of 2 over two pages, a page past the end, a page size above 50, role filter, sort by email and by first name both ways, invalid `sort` and `filters` JSON, all after updates and deletes | `admin/list-*` | the order of rows without an ORDER BY (TypeORM pages ids in key order, then reads the page without one), `hasNextPage`, soft-deleted rows left out |
| users admin | create (with and without role and status, unknown role, unknown status, duplicate email, an email of a soft-deleted user), read (existing, deleted, unknown, not a number), update (names, email to a taken one, role, status, password), delete twice | `admin/create-*`, `admin/get-*`, `admin/update-*`, `admin/delete-*` | the answer of `save()` (relations given by id come back without their names), 500s from the database, soft delete |
| access | user and anonymous on admin routes, an admin on `me` routes | `access/*`, access matrix | no new open door |
| protocol | unknown route, route without the version, malformed JSON, wrong content type, HEAD, OPTIONS | `protocol/*` | the layers the port keeps unchanged |
| probes | missing and wrong-typed fields, empty and `null` bodies, unknown ids | generated | error answers where ports differ most |
| database rows | users (email, names, provider, role and status by name, photo, password as bcrypt cost, deleted or not), sessions per user (total, deleted), files (path pattern), roles, statuses | logical tables read after the run | what was written, including soft deletes and the partial writes of failing requests |
| database schema | columns (type, length, nullability, default, position), indexes, constraints (primary keys, unique keys, foreign keys with ON UPDATE / ON DELETE) and extensions of `public`, TypeORM's `migrations` table left out | four logical tables from `information_schema` and `pg_catalog` | "same schema" is checked: names of constraints and indexes, `timestamp` against `timestamptz`, precision, the uuid default, cascades |
| timestamps | per table `user` and `session`: rows, rows whose `updatedAt` is after `createdAt`, rows with sub-millisecond `createdAt`, `updatedAt` and `deletedAt`, rows whose `deletedAt` equals `updatedAt`, rows with a time before the database's start (written from the application's fixed clock) | one logical table of counts | `@CreateDateColumn` / `@UpdateDateColumn` / `@DeleteDateColumn` are written by PostgreSQL (`now()`, microseconds); a port that writes them from JavaScript changes these counts and no answer |

## Pass criteria

<!-- Fixed now, before any result. The project's default thresholds, never wider ones. -->

- Every item of the report passes at the default comparator settings (`failOn: any`): no high, medium or low finding.
- No waiver and no normalisation added for this proof (no `mask`, `ignore` or `sortArrays`). The scaffold's RealWorld
  waiver is removed: this original is not a RealWorld backend.
- Noise floor: 0 requests differ between two runs of the original.
- A scout run before the port, with the original on both sides, must give no finding and a noise floor of 0; anything
  else is a rig or corpus fault, fixed (with an amendment here) before the port starts.
- At least 10 planted defects (`examples/api-typeorm-to-prisma/rig/mutants.json`), each run on its own with
  `scripts/api-proof/mutants.mjs` on a hosted runner after a clean baseline; every miss written down with its reason in
  `proof/DEFECTS.md`. Predictions, fixed now:

  | Planted defect | Predicted | Why |
  |---|---|---|
  | eager relations lost: a user is read without `role` and `status` | caught | every user answer has both |
  | the `__entity` marker TypeORM's `@AfterLoad` adds is not written on loaded relations | caught | every loaded `role` and `status` carries it |
  | soft-delete filter lost in `findByEmail` | caught | login of the deleted user and register with its email answer differently |
  | soft delete turned into a hard delete (row removed instead of `deletedAt` set) | caught | the users table and the register-again request (500 on the unique email in the original) |
  | `createdAt` written by the application (`temporal.CreatedAt` or `new Date()`) instead of the database default | caught | the timestamps table (fixed application clock, millisecond values); answers mask the value |
  | `updatedAt` not set on update | caught | the timestamps table (`updatedAt` after `createdAt`) |
  | an update that changes nothing still writes the row (TypeORM's `save()` sends no UPDATE then) | caught | the timestamps table for the user updated with an empty body, and the row order of the next list |
  | the answer of create / update re-read from the database instead of TypeORM's merged entity | caught | the admin create answer has `role: {id}` without `name` in the original |
  | a foreign key with ON DELETE CASCADE where TypeORM made NO ACTION (`session.userId`) | caught | the schema constraints table |
  | Prisma's default names for keys and indexes (`user_pkey`, `user_email_key`) instead of TypeORM's (`PK_...`, `UQ_...`) | caught | the schema constraints and indexes tables |
  | the `file.id` default `gen_random_uuid()` (what `prisma contract infer` writes for this database) instead of `uuid_generate_v4()` | caught | the schema columns table |
  | date columns as `timestamptz(3)` (`temporal.UpdatedAt`) instead of `timestamp` with 6 digits | caught | the schema columns table |
  | the users list sorted by id within a page (an ORDER BY the original's page read does not have) | caught | the list after updates comes back in table order in the original |
  | the role filter of the users list ignored | caught | the role-filter request |
  | refresh rotates the hash of a soft-deleted session only in the original (the port's update filters `deletedAt`) | missed | both answer 401 and the session hash is random, so neither an answer nor a compared column shows it |

- The verdict comes from a hosted run (`API proof (hosted)`), first on the branch, then from `main` for the ledger.

## Not compared

- The four social logins: they need real provider tokens (Google, Facebook, Apple, Twitter); only their error answers
  reach the probes.
- Mail contents and the reset-password success path (its token is signed with the user's password hash, which the
  corpus cannot know); the confirmation success path runs through the pre-made token only for user id 3.
- The document (Mongoose) variant of the boilerplate, the S3 file drivers, Redis workers, i18n beyond the default
  language.
- TypeORM features the original does not use, so nothing here proves their port: transactions (no `transaction()` or
  `@Transactional()` in the relational code; each `save()` is its own statement), cascades in `@OneToMany`, lazy
  relations, entity listeners other than `@AfterLoad`, `synchronize`, `Repository.query` raw SQL, native enums (roles
  and statuses are lookup tables with ids), naming strategies.
- The TypeORM CLI itself: `migration:run` and the seeds are compared through the tables they leave, not run against an
  existing production database.
- Values of ids, tokens, file names, password hashes and session hashes (masked, captured or reduced to a pattern or a
  bcrypt cost); JSON key order inside a body (bodies are compared parsed); headers outside the configured list.
- Load, latency and concurrency (requests are sent one at a time).

## Amendments

<!-- Each change: date, what changed, why. Never change a criterion to fit a result. -->

Amendments 1 to 3 are made after the scout and before the first port commit; none changes a pass criterion or a prediction.
Amendment 4 is made after the first defect run and before the scored one.

1. 24 Dec 2026, rig. The first scout (original on both sides, run 51447705164) never started a server: the fixed clock
   replaced `Date` with a subclass, and Mongoose, which the application loads even on PostgreSQL, refuses a schema type
   whose function name is not `Date`. `rig/clock.cjs` now keeps the real `Date` behind a Proxy (same fixed instant for
   `Date.now()`, `new Date()` and `Date()`). The second scout (run 51449244859) is clean: 365/365 items, 0 findings,
   noise 0/342.
2. 24 Dec 2026, corpus. Two requests added before the port: `admin/delete-07b-bob-refresh` and
   `admin/delete-09b-cy-refresh-after` (refresh with the token of a user deleted by the admin, and of a user who deleted
   themselves). Why: the original's session read joins the eager user with the user's own `deletedAt IS NULL` in the ON
   clause, so the session comes back with no user and the refresh fails with 500; a port that loads the session's user
   without that condition answers 401. The original answers 500 to both in the second scout.
3. 24 Dec 2026, wording. "Not compared" says each `save()` is its own statement. It is not: TypeORM wraps every
   `save()` in `START TRANSACTION` ... `COMMIT` (its select of the stored row and the write). Nothing in the application
   asks for a transaction, and a single-statement write leaves the same rows, so nothing compared changes.
4. 24 Dec 2026, planted defects. The prediction "date columns as `timestamptz(3)` instead of `timestamp` with 6 digits"
   is not planted. The runner plants one edit per defect; the edit in the planned `migration.ts` made the port refuse to
   start in defect run 51514650549 (Prisma ORM's `MIGRATION.SCHEMA_VERIFY_FAILED`: the migrated schema differs from the
   migration's destination contract). A port that wrote `temporal.*` types in its contract would plan a consistent
   migration and start, so this mistake stays untested here: DEFECTS.md lists it outside the scored table and
   `proof/README.md` under "Not covered". The other 14 predictions are unchanged. Two defects are planted differently
   than first written, before any scored run: `eager-relations-lost` in the row mapper (dropping `.include()` does not
   compile, because the read's result type then lacks `role` and `status`) and `updated-at-not-set` as an update
   without the `updatedAt` column (the callback form does not compile without it).
5. 24 Dec 2026, port dependencies. Dependabot's in-range security updates for the port are folded into one change:
   handlebars 4.7.9 to 4.7.10, @nestjs/config 4.0.3 to 4.0.4, @nestjs/swagger 11.2.6 to 11.4.8 and lodash 4.17.23 to
   4.18.1 (with the lock file changes those bring). The port then no longer has the original's exact pins for these
   four; nothing in the data layer changes. Kept out: majors (nodemailer 8 to 10, release-it 19 to 21 with the undici
   and basic-ftp fixes it carries) and mongoose 9.4.1 to 9.13.6, which the original pins and still loads on PostgreSQL
   (the document persistence of the boilerplate stays in the port, as it is in the original). The criteria and
   predictions are unchanged; the change is kept only if a branch proof gives the same numbers.
6. 24 Dec 2026, port dependencies. Dependabot's in-range security update multer 2.1.1 to 2.5.0 (#1136) is taken in
   the port, so the port no longer has the original's exact multer pin either; file upload is outside the data layer.
   Branch proof 51542559980 on the update gave the same numbers (365 of 365, 0 findings, matching the committed
   report). The criteria and predictions are unchanged.
