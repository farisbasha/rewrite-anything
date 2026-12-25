# Port log: prisma7-to-prisma8

Written while you port, not after. Each time the original surprised you, the pack was silent or wrong, or a proof run
found a difference, add one entry. Then turn the entries that will happen again into rules (card
`harness/contrib/pack/3-port.md`). `rwa pack done prisma7-to-prisma8` checks this file.

## What I read

- The Prisma 8.0.1 release notes (https://github.com/prisma/orm/releases/tag/v8.0.1) and the v8.0.0-rc.30 breaking
  changes (https://github.com/prisma/orm/releases/tag/v8.0.0-rc.30): maturity levels, `undefined` filters refused,
  writes without a condition refused, capabilities required.
- "Upgrade to Prisma 8" (https://www.prisma.io/docs/guides/upgrade-prisma-orm), the one-pass PostgreSQL guide
  (https://www.prisma.io/docs/guides/upgrade-prisma-orm/postgresql) and the route-by-route guide's step 2.5 on
  `tsconfig.json`.
- "Coming from Prisma ORM 7" (https://www.prisma.io/docs/orm/coming-from-prisma-orm-7), "Use a Prisma ORM 7 schema"
  (https://www.prisma.io/docs/cli/configuration#use-a-prisma-orm-7-schema), the raw queries reference and the ORM client
  reference (`where`, `with`, `create`, `updateFirst`, `limit`, `offset`).
- The original at b8732b16: `orm/express/src/index.ts`, `prisma/schema.prisma`, `prisma/seed.ts`, `prisma.config.ts`,
  `package.json`, `tsconfig.json`, README.
- This repository: `packs/mongoose-to-prisma` and `packs/express4-to-express5` (the shape of a backend upgrade pack),
  `docs/api-mode.md` (the `db` section), `scripts/api-proof/`.

## Log

1. Guide step 1.1 installs the ORM packages before `pg`. The original pins `pg` at exactly 8.20.0, and
   `@prisma/orm-target-postgres` 8.0.1 has the peer `pg@^8.22.0`, so that `npm install` stopped with ERESOLVE. Installed
   `pg@^8.22.0` in the same command as the ORM packages (8.23.1 resolved). `dotenv` was already a dev dependency of the
   example; `src/db.ts` imports it at run time, so it moved to `dependencies`. TypeScript 5.8.2 to 5.9.3 (guide
   prerequisite).
2. `npx tsc --noEmit` failed with TS18028 inside `@prisma/orm-*` type files (private class fields) because the example's
   `tsconfig.json` has no `target`, and `moduleResolution: node` cannot resolve the packages. The app runs with `tsx`, so
   step 2.5's `tsx` case applies: `module: preserve`, `moduleResolution: bundler`, plus `target: es2022`.
3. `contract emit`, `db sign`, `migration plan --name init` and `db migrate` on the database the original's Prisma 7 CLI
   built: signed with no earlier signature, the baseline has 5 operations (schema, two tables, the unique index, the
   foreign key) written as `migration.ts` with `ops.json`, and `db migrate` reported no operation. The DDL preview keeps
   `timestamp(3)`, `DEFAULT now()`, `ON DELETE SET NULL ON UPDATE CASCADE`. On an empty database the same `db migrate`
   applied the baseline and the rewritten seed ran.
4. The example had no committed migrations (its README runs `prisma migrate dev --name init`), so there was no
   `prisma/migrations` to delete; the proof's databases are built by that same command on both sides. The deploy script
   is `prisma db sign && prisma db migrate`, run before the server.
5. First local comparison (original and port on Fida's Mac, PostgreSQL 17.7, the 91 requests, ids masked, keys sorted):
   10 of 91 differed. `users/11` and `posts/07` (a number for `email` and `title`): Prisma 7 refused it with a 500,
   Prisma 8 stored `"12345"` and `"42"`. Added the type checks Prisma 7 made (`keep.01`).
6. `users/13` (`posts: []`): Prisma 7 created the user, Prisma 8's nested `create([])` threw. The callback is left out
   for an empty list (`query.02`).
7. `posts/13` (`/post/1.5`) answered post 1 on Prisma 7 and a 500 on Prisma 8; `feed/16` (`take=1.5`) gave one row on
   Prisma 7. Prisma 7 cut fractions for `Int` arguments (`keep.03`). `drafts/06` (`/user/abc/drafts`): Prisma 7 answered
   `[]` (NaN sent as `null`), Prisma 8 a 500 from PostgreSQL; `posts/11` failed on both (`keep.02`).
8. `feed/10` to `feed/12`: with `take` or `skip` and no `orderBy`, Prisma 7 ordered by `id`; without them it sent no
   order (`feed/01` follows the table's physical order). `feed/14` (`take=-1`) gave the last post by `id` (`keep.04`,
   `keep.05`). `feed/20`, `feed/21` (`orderBy=bogus`, empty) were 500s from Prisma 7's validation (`keep.06`).
9. `feed/05`, `feed/06`: Prisma 7's `contains` does not escape `%` and `_` (a `%` search returns every post); `feed/09`
   (`\`) returns none. The port's first version escaped them and was wrong; `like` gets the value as written
   (`query.07`, PREREG amendment 1).
10. After 5 to 9, the local comparison matched 91 of 91 answers, and the five database tables (users, posts, columns,
    indexes, constraints) matched row for row.
11. `connect: { email }` has no Prisma 8 form (`connect()` takes the primary key): the port reads the author by email,
    throws when there is none (Prisma 7's P2025, a 500 here), then connects by id (`query.03`).
12. Planting `updatedat-timestamptz6`: `prisma db update` refused the `ALTER TYPE` with `CLI.CONSENT_REQUIRED` and
    named `--delete Post.updatedAt` (`setup.08`).
13. The planted `deploy-without-sign` (deploy runs `prisma db migrate` alone) was predicted caught and was missed in the
    hosted seeded-defect run 51406407272. Repeated by hand on Fida's Mac on a fresh database set up by Prisma 7: `db
    migrate` printed "Applied 1 migration(s) (1 of 5 operation(s); the other 4 had nothing to do, since their
    postchecks already held)" and signed the database. The schema and rows are the same as with `db sign`, so the proof
    has nothing to see. `setup.04` now says so.

## Turned into rules

- setup.01: from entry 1
- setup.06: from entry 2
- setup.04, setup.05: from entries 3, 4 and 13
- setup.08: from entry 12
- keep.01: from entry 5
- query.02: from entry 6
- keep.02, keep.03: from entry 7
- keep.04, keep.05, keep.06: from entry 8
- query.07: from entry 9
- query.03: from entry 11

## Not turned into rules

- The example's fixed port 3000 and its `tsx` start: properties of this sample, handled in the rig.
- The order of rows from an unordered `findMany`: both versions send no `ORDER BY`, so the order is PostgreSQL's and the
  same on both sides; nothing to port.
