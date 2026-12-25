# Pre-registration: prisma7-to-prisma8

Write this file before any port file exists and commit it on its own: `rwa pack done prisma7-to-prisma8` checks that its commit
comes before the first port commit. After the port starts, never edit a section above "Amendments": add an amendment
instead. Cards: `harness/contrib/pack/1-original.md` and `harness/contrib/pack/2-prereg.md`.

## Application

<!-- The original application, as it is upstream. Keep every line. -->

- Repository: https://github.com/prisma/prisma-examples, folder `orm/express`
- Commit: b8732b161e856fd79a1822f04640c095161ab13a (23 Dec 2026, the head of the default branch `latest`). The folder
  last changed in a7d284bf6eda24035dc4e09267a2eb2e09c640be (27 Aug 2026); it has been on Prisma ORM 7.0.0 since
  add894e444 ("Update all examples to Prisma 7", 19 Nov 2025).
- Licence: Apache-2.0, the repository's `LICENSE` at that commit (GitHub reports `Apache-2.0`). The folder's own
  `package.json` says `"license": "MIT"`; both are permissive, the port keeps the repository's licence text in
  `port/LICENSE-original` and says so.
- What it is and who uses it: Prisma's own REST example for Express on PostgreSQL, the template that
  `npx try-prisma@latest --template orm/express` installs; prisma/prisma-examples has 6,648 stars on 23 Dec 2026. It is
  a sample, not a production application: the proof shows the upgrade of a real, maintained Prisma 7 code base, small
  enough to port and prove in full.
- Stack: Express 5.1.0, Prisma ORM 7.0.0 with `@prisma/adapter-pg` 7.0.0 and `pg` 8.20.0, the `prisma-client` generator
  writing to `prisma/generated`, TypeScript 5.8.2 run with `tsx` (its only script, `dev`), PostgreSQL.
- Size: 9 endpoints (`POST /signup` with nested post creates, `POST /post` with `connect` by email, `PUT
  /post/:id/views` with `increment`, `PUT /publish/:id`, `DELETE /post/:id`, `GET /users`, `GET /user/:id/drafts`, `GET
  /post/:id`, `GET /feed` with `contains` search, `take`, `skip` and `orderBy`), two models (`User`, `Post`).
- Candidates you looked at and why you did not use them:
  - umami-software/umami (MIT, 41,009 stars, Prisma 7.10.1 on PostgreSQL, Next.js API): its analytics layer builds SQL
    strings at run time for `$queryRawUnsafe` in about 100 query files, and it reads through
    `@prisma/extension-read-replicas` (`$extends`). Prisma 8 has no form for a SQL string built at run time (the raw
    queries reference only has the `db.raw.sql` tagged template with a type per returned column), and `$extends` and read
    replicas are listed under "Not available" in "Coming from Prisma ORM 7". A port of that layer is a project of its
    own; it is the next candidate once this pack exists.
  - hoppscotch/hoppscotch backend (MIT, 81,202 stars, Prisma 7.10.1): GraphQL first, 235 typed calls, 12 filters with
    `mode: 'insensitive'` (no Prisma 8 form yet, same "Not available" list), sign-in by magic link or OAuth.
  - pdovhomilja/nextcrm-app (MIT, 761 stars, Prisma 7.10.1): Next.js server actions and little API surface.
  - gothinkster/node-express-realworld-example-app: Prisma 4, not 7. calcom, documenso, dub, rallly: copyleft or other
    licences. langfuse and trigger.dev: still on Prisma 6.

## Proof kind and setup

- Kind: api (card `harness/contrib/pack-api.md`), with the database rows of both sides compared after the run
  (PostgreSQL, the only database on which Prisma 8 is generally available; MySQL, MariaDB, SQLite and MongoDB are Early
  Access per the 8.0.1 release notes).
- Original: built from the pinned commit, folder `orm/express`, with `npm install` (the example has no lockfile; every
  direct dependency is pinned exactly in its `package.json`), `prisma generate` at build time, started with `npx tsx
  src/index.ts` on Node 22 (Prisma 8 needs Node 22.18 or newer; the same Node on both sides), `NODE_ENV=production`,
  `TZ=UTC`. It listens on port 3000; nothing in the checkout changes.
- Database, both sides: an own PostgreSQL 17.7 per side (`mirror.gcr.io/library/postgres:17.7`, data on tmpfs, fresh on
  every reset). Both are set up by the ORIGINAL's Prisma 7.0.0 CLI as its README says: `prisma migrate dev --name init`,
  then `prisma db seed` (its `prisma/seed.ts`: Alice, Nilu and Mahmoud with four posts). So the port meets an existing
  Prisma 7 database with data and a `_prisma_migrations` table, as an upgrade does in production.
- Port: the same application upgraded to Prisma 8 (`prisma` ^8.0.1, `@prisma/orm-postgres` ^8.0.1 and its platform
  packages), the way the official guide "Prisma ORM 6 or 7 to 8 (PostgreSQL)" does it in one pass
  (https://www.prisma.io/docs/guides/upgrade-prisma-orm/postgresql): Prisma 8 reads the unchanged `schema.prisma` through
  `prisma7Schema(...)`, the emitted contract and the baseline migration are committed, and on start the port runs what a
  deploy runs against an existing database: `prisma db sign` (guide step 2.3), `prisma db migrate` (step 3.1, which must
  find no operation), then the server. Express, the routes and the response code stay as they are.
- No clock or random seed: ids are masked to their shape by the comparator, timestamps are masked to their shape; in the
  database the timestamps are compared through facts that do not depend on the clock (below).

## What will be compared

<!-- One row per request group (api) or per state (web, app). At least three rows. Errors, empty lists and signed-out
states count: they are where ports differ. -->

The corpus is this proof's own requests in `examples/api-prisma7-to-prisma8/prisma7-vs-prisma8.api.json` (91 requests),
plus the generated probes. The application has no authentication, so there is no access matrix.

| Id | Request or state | How it is reached | Why it matters |
|---|---|---|---|
| users | sign up with and without posts, without name, `name: null`, duplicate email, no email, empty and missing body, `posts` not a list, extra post fields, empty post list, a post without title; list users | `users/01` to `users/15` | nested create (`posts: { create: undefined }` is left out by Prisma 7), the unique violation (P2002 in Prisma 7, SQL state 23505 in Prisma 8) reaching Express as a 500, `null` against a missing field |
| posts | create with known, unknown and missing author, without title or content, `content: null`, a number as title; read by id, unknown, `abc`, negative, fraction, 0, too big | `posts/01` to `posts/15` | `connect` by a unique field that is not the key, `findUnique` against `whereUnique`/`where().first()`, `Number(id)` giving `NaN` |
| views | increment twice, a seeded post, unknown and non-numeric ids, read back | `views/01` to `views/06` | `{ increment: 1 }` has no Prisma 8 form; `update` of a missing row (P2025, caught by the route) against Prisma 8's null |
| publish | toggle three times, a seeded draft, unknown, `0`, `abc`, negative | `publish/01` to `publish/08` | `where: { id: Number(id) \|\| undefined }`: Prisma 8 refuses an `undefined` filter value and a write without a condition (rc.30 breaking changes) |
| drafts | drafts of a seeded author, of new users, none, unknown and non-numeric user | `drafts/01` to `drafts/07` | `findMany` with two filters, `NaN` in a filter |
| feed | all, search in title and content, case, `%`, `_`, `\`, empty search, `take`/`skip` numbers, 0, negative, text, fraction, twice; `orderBy` asc, desc, unknown, empty; a list as search | `feed/01` to `feed/24` | `contains` has no Prisma 8 form (it becomes `like`), optional filters (`take: Number(take) \|\| undefined`), `include: { author: true }`, the order of rows when `orderBy` is undefined |
| delete | delete, again, read the deleted post, unknown, `abc`, a seeded post, feed and users after | `delete/01` to `delete/08` | `delete` of a missing row (P2025, unhandled, 500) against Prisma 8's `deleteFirst` |
| protocol | unknown route, malformed JSON, text body, HEAD, OPTIONS, trailing slash, wrong method, upper-case path | `protocol/01` to `protocol/08` | the Express layer the port keeps unchanged |
| probes | missing and wrong-typed fields, empty, `null` and invalid JSON bodies, wrong content types, unknown ids | generated | error answers where ports differ most |
| database rows | `User` (email, name, number of posts), `Post` (title, author email, content, published, viewCount, and three clock-free facts: `updatedAt = createdAt`, `updatedAt > createdAt`, both at millisecond precision) | `db` section of the config, read after the run | writes that answer alike but store differently, `@updatedAt` and `@default(now())` filled by the client |
| database schema | the columns of `User` and `Post` in `information_schema.columns` (type, nullability, default, datetime precision), their indexes (`pg_indexes`) and constraints (`pg_constraint`) | same | migration history carried over: the signed database must keep the Prisma 7 schema exactly; Prisma 8's own `prisma` schema and the `_prisma_migrations` table are left out |

## Pass criteria

<!-- Fixed now, before any result. The project's default thresholds, never wider ones. -->

- Every item of the report passes at the default comparator settings (`failOn: any`): no high, medium or low finding,
  database tables included.
- No waiver, no normalisation added for this proof (no `mask`, `ignore` or `sortArrays`).
- Noise floor: 0 requests differ between two runs of the original.
- `prisma db migrate` on the signed database plans no operation (it is in the port's start; a failure there stops the
  side, and every request then fails).
- At least 10 planted defects (`examples/api-prisma7-to-prisma8/rig/mutants.json`), each run on its own with
  `scripts/api-proof/mutants.mjs` on a hosted runner after a clean baseline; every miss written down with its reason in
  `proof/DEFECTS.md`. Each one is a mistake the Prisma 8 changes make easy, with its source. Predictions, fixed now:

  | Planted defect | Source of the change | Predicted | Why |
  |---|---|---|---|
  | `increment` dropped: the views update writes `viewCount` unchanged | "Not available": `increment` becomes `fns.add` | caught | `views/01`, `views/02` answer the count |
  | `increment` as read-then-write (`viewCount: post.viewCount + 1` from an earlier read) | same | missed | requests are sent one at a time, so no lost update happens |
  | the search filter in the feed dropped when it moves into `with()` | rc.30: optional filters go in `with()` | caught | `feed/02` to `feed/08` return fewer posts in the original |
  | `contains` ported as `ilike` (case-insensitive) | "Coming from Prisma ORM 7": `contains` becomes `like` | caught | `feed/03` searches `prisma` in lower case |
  | `contains` ported as `like('%' + s + '%')` without escaping `%`, `_` and `\` | same | caught if the original escapes them, otherwise missed; decided by `feed/05`, `feed/06`, `feed/09` on the original before the port, and written down as an amendment | a `%` search matches every post when unescaped |
  | the missing-row check dropped on the views update (Prisma 8 answers `null`, the route sends it) | `updateFirst` returns the row or nothing; Prisma 7's `update` threw P2025 | caught | `views/04` expects the route's error message |
  | the missing-row check dropped on delete (`deleteFirst` gives `null`, the route sends 200) | same | caught | `delete/02`, `delete/04` expect 500 |
  | `include("author")` dropped from the feed | `include` becomes `.include(...)` | caught | every feed post has `author` |
  | `skip` ignored in the feed (`.offset` dropped) | `skip`/`take` become `.offset`/`.limit` | caught | `feed/11`, `feed/12` |
  | nested post create drops `content` | nested writes become relation callbacks | caught | `users/03` answers only the user, but the `Post` rows differ |
  | the port starts without `prisma db sign`, so `db migrate` meets an unsigned Prisma 7 database | guide steps 2.3 and 3.1 | caught | `db migrate` tries to apply the baseline to tables that exist and the side does not start, or it starts on a database that differs |
  | the contract widens `updatedAt` to `timestamptz(6)` and the port applies that migration | "Use a Prisma ORM 7 schema": a `Date` holds milliseconds | caught by the database schema table, missed by the answers | the column type and precision differ; JSON timestamps keep milliseconds |
  | `@updatedAt` not refreshed by the publish update (the field written back with the value read before) | `@updatedAt` is filled by the client in both versions | caught by the database rows, missed by the answers | `updatedAt > createdAt` differs; timestamps in bodies are masked |
  | the unique violation answered as 409 by a new `sqlState === "23505"` branch | P2002 becomes SQL state 23505 | caught | `users/05` expects the original's 500 |

- The verdict comes from a hosted run (`API proof (hosted)`), first on the branch, then from `main` for the ledger.

## Not compared

- Prisma 8's own records in the database: the `prisma` schema (`prisma.signatures`) and the `_prisma_migrations` table
  Prisma 7 left behind (the guide keeps it and Prisma 8 ignores it).
- The port's seed script: the guide replaces `prisma db seed` with a script run by `tsx`, but both databases are seeded
  by the original's Prisma 7 seed, so the rewritten seed is not run by the proof.
- A database the port creates from nothing (`prisma db migrate` applying the baseline to an empty database): the proof
  only covers the upgrade of an existing Prisma 7 database.
- Load, latency and concurrency: requests are sent one at a time (a read-then-write `increment` is not exercised).
- Headers outside the comparator's default list; JSON key order inside a body; the exact values of ids and timestamps
  (masked to their shape).
- Other applications: one sample with two models. Enums, `@db.Date`/`@db.Time` fields, relation counts (`_count`),
  cursors, Decimal, JSON and list fields, raw SQL, transactions and `$extends` are not in this application, so the
  Prisma 8 changes that touch them are not exercised here.
- Other databases: MySQL, MariaDB, SQLite and MongoDB are Early Access in Prisma 8 and not proved.

## Amendments

<!-- Empty until the port starts. Each change after that: date, what changed, why. Never change a criterion to fit a result. -->

1. 23 Dec 2026, after running the original with the corpus on Fida's Mac (Prisma ORM 7.0.0, PostgreSQL 17.7, before any
   hosted run): `feed/05` and `feed/06` return every published post and `feed/09` none, so Prisma ORM 7's `contains` does
   not escape `%`, `_` or `\`. By the rule fixed above, the planted "`like` without escaping" defect is missed: it is the
   correct port itself, so a patch would change nothing and it is not planted. Its mirror is planted instead,
   `contains-escaped` (the port escapes them), predicted caught by `feed/05` and `feed/06`. The prediction table above is
   unchanged.
2. 24 Dec 2026, after the first hosted run (51406350168: 279 of 285 items pass, 6 candidates, 0 findings, noise 0). The
   six candidates were `drafts/04-ann` and its five probes, which could not be sent because `ann_id` was never
   captured. The access matrix (on by default) had sent the first `POST /signup` once before the corpus request, so
   the corpus's own `users/02-signup-ann` met a duplicate email on both sides. A debug run (51415813749, PostgreSQL
   statement log) showed the two inserts. The config now sets `matrix.isolatedWrites: true`
   (docs/api-mode.md), so every write endpoint is tried in its own reset trial. Requests, tables, keys, failOn and the
   predictions do not change.
