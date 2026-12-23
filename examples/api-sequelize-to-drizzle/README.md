# Example: RealWorld (Conduit), Sequelize 6 to Drizzle ORM 0.45

The data layer of an Express 5 backend moved from Sequelize to Drizzle ORM on the same Postgres schema, proven by
`rwa prove api` **in this repository's CI on a GitHub-hosted ubuntu runner**, with nothing run on a maintainer's
machine. Pack: [packs/sequelize-to-drizzle](../../packs/sequelize-to-drizzle).

| old | new | items passing | findings (high / medium / low) | noise floor |
|---|---|---|---|---|
| Express 5 + Sequelize 6.37 + pg + Postgres 17 (Node 22) | the same Express 5 app + Drizzle ORM 0.45.4 + pg + Postgres 17 (Node 22), same schema | 754 of 754 (verdict `pass`) | 0 / 0 / 0 (22 waived, see below) | 0 of 721 requests differ between two runs of the original |

The numbers are from the ledger run 51400929920 from `main` (port and judge at 0e13a477; entry
`sequelize-to-drizzle/2026-12-23-51400929920`), whose report is in `results/`. The branch runs before the merge gave
the same: 51390670055 (with the noise run) and 51388913103 (`--noise-runs 0`). The scout run 51386609961, the original
on both sides, gave 754 of 754 with a noise floor of 0 of 721 before the port existed.

## What is compared

- 721 requests per run, the same corpus as the express-to-axum proof of this original, imported, never copied: the
  RealWorld conformance collection (157, Bruno, pinned spec commit), the shared `flow/` requests of
  `examples/api-express-to-fastify` (30), the `edge/` (60) and `cors/` (5) requests of `examples/api-express-to-go`, the
  `quirks/` requests of `examples/api-express-to-axum` (26), all through `examples/adapters/config-requests`; this
  proof's own 21 `orm/` requests (tags created out of alphabetical order, two comments, favourites by two users, a
  rename, a user update with a null bio, a delete of an article that still has comments, favourites and tags); and
  422 generated probes.
- Status, the normalised JSON body and the headers `content-type`, `www-authenticate`, `allow`, `location`, `vary` and
  the CORS response headers of every response.
- The database after the run, ten logical tables with one SQL per table, the same on both sides: users, articles (with
  their tags), comments, follows, favourites and tags (rows), plus the schema of `public` (29 columns with type, length,
  nullability, default and position; 7 indexes with their definitions; 9 foreign keys with name, referenced table and
  ON UPDATE / ON DELETE actions) and a timestamps table (per table Users and Comments: rows, rows whose `updatedAt` is
  after `createdAt`, rows with sub-millisecond times, rows whose `updatedAt` is before `createdAt`).
- The access matrix: 23 GET endpoint rows by three roles (anonymous, a second user, as written).
- One waiver, `corpus-cascade-both-sides` (22 items), the same as in every Express proof of this original and fixed in
  the pre-registration: the RealWorld collection creates articles without `tagList`, the original answers 500 and never
  yields their slug or comment id, so both sides get the same placeholder and answer alike.

The original's statuses over the 721 requests: 209 × 404, 208 × 500, 155 × 200, 84 × 401, 41 × 201, 17 × 422,
4 × 204, 3 × 403. The 500s carry Postgres, Sequelize, JavaScript, jsonwebtoken and bcrypt messages, so they are where a
data-layer port differs first.

## How the port was made

`port/` is the original's `backend/` with its data layer replaced; routes, middleware, controllers' statement order,
JWT, bcrypt, cors and the error handler are the original's. `models/`, `config/`, `migrations/` and `seeders/` are gone;
in their place:

- `db/schema.js`: the seven tables `sync()` made, as Drizzle tables with the original's names and named foreign keys;
  `drizzle/0000_init.sql` creates them with Drizzle's `migrate()` at start, where the original called `sync()`.
- `db/index.js`: the client on `pg`, `whereEq()` (a WHERE value written inline the way Sequelize's `escape()` writes
  it), Sequelize's string check before a write, and `fromDatabase()`, which unwraps Drizzle's `DrizzleQueryError` for
  the error handler.
- `db/articles.js`: the three reads whose answers depend on Sequelize's SQL shape (an article with its includes, the
  list, its count), as `sql` queries. Everything else is the query builder: 34 builder call sites, 3 `sql` queries.
- `helper/helpers.js`: the association methods the original called on instances (`hasFollower`, `countFollowers`,
  `hasUser`, `countUsers`) as builder queries, and the models' `toJSON()` overrides as functions.

Where the pack was silent and the rule each case became: [packs/sequelize-to-drizzle/proof/PORT-LOG.md](../../packs/sequelize-to-drizzle/proof/PORT-LOG.md).

## Can the proof fail? Planted defects

17 Drizzle porting mistakes, predicted in the pre-registration, planted one at a time by `scripts/api-proof/mutants.mjs`
([rig/mutants.json](rig/mutants.json)); the result per defect is in
[packs/sequelize-to-drizzle/proof/DEFECTS.md](../../packs/sequelize-to-drizzle/proof/DEFECTS.md).

## Reproduce

In CI: Actions tab, workflow "API proof (hosted)", `pair` = `sequelize-to-drizzle`; the planted defects: workflow "API
seeded defects (hosted)", `pair` = `api-sequelize-to-drizzle`. Locally, with Docker, Node 20 or newer, git, curl and bash
(see [docs/api-proofs.md](../../docs/api-proofs.md)):

```bash
npm ci && npm run build
scripts/api-proof/run.sh examples/api-sequelize-to-drizzle out     # report, findings, board, logs in ./out
```

Fast loop: add `--no-probes --noise-runs 0`. Containers, network and images are named `rwa-sd-*`; the host ports are
18401 (original) and 18402 (port).

## Limits and licences

- One application, which uses no Sequelize hooks, scopes, `paranoid` models, transactions or `underscored` naming; the
  pack has no rule for them.
- `sync({ alter: true })` against an older database is not exercised: every reset starts empty.
- No lock file on either side: the original has none in `backend/`, and the port keeps its version ranges for every
  shared dependency (drizzle-orm pinned to 0.45.4). The stack probes record what each run resolved.
- Requests are sent one at a time: concurrency, load and the original's unawaited `setAuthor()` race are not exercised.
- The original is MIT ([port/LICENSE-original](port/LICENSE-original)); it is cloned at run time from its pinned commit
  and never copied here.
