# Pre-registration: sequelize-to-drizzle

Write this file before any port file exists and commit it on its own: `rwa pack done sequelize-to-drizzle` checks that its commit
comes before the first port commit. After the port starts, never edit a section above "Amendments": add an amendment
instead. Cards: `harness/contrib/pack/1-original.md` and `harness/contrib/pack/2-prereg.md`.

## Application

<!-- The original application, as it is upstream. Keep every line. -->

- Repository: https://github.com/TonyMckes/conduit-realworld-example-app (the `backend/` folder)
- Commit: 5e127d8569b300e0a21dc2c20ea680da4967b1aa (1 Jun 2026)
- Licence: MIT, `LICENSE` at the repository root at that commit.
- What it is and who uses it: a RealWorld (Conduit) backend on Express 5.2 and Sequelize 6.37 with Postgres (`pg`),
  listed by the RealWorld project; 126 stars and 314 forks on 23 Dec 2026. It is also the original of the six
  `express-to-*` packs of this repository (Fastify, Hono, NestJS, Go, Axum, FastAPI), so its answers through the shared
  corpora are known: 655 of 655 items and a noise floor of 0 of 630 requests in the express-to-axum ledger run.
- Size: 19 endpoints (register, login, current user, update user; profile, follow, unfollow; article list with tag,
  author and favourited filters, feed, create, read, update, delete; favourite, unfavourite; comments list, create,
  delete; tags) plus the JSON 404 of unknown routes. Four Sequelize models (`User`, `Article`, `Comment`, `Tag`) and
  three join tables Sequelize makes from `belongsToMany` (`TagList`, `Favorites`, `Followers`), created by
  `sequelize.sync({ alter: true })` at start.
- Candidates you looked at and why you did not use them: sequelize/express-example (the sample named in
  `packs/wanted.yaml`; MIT, 2,477 stars; three CRUD resources with no login, no join table read in a response and a
  SQLite file database, so little of what a Sequelize port gets wrong is reachable); manikandanraji/youtubeclone-backend
  (MIT, 678 stars; Express + Sequelize on Postgres, but it needs Cloudinary uploads for its main flows and has no corpus);
  bezkoder/nodejs-express-sequelize-mysql (410 stars) and bezkoder/node-express-sequelize-postgresql (167 stars): no
  licence; cirosantilli/node-express-sequelize-nextjs-realworld-example-app (102 stars): no licence file and a Next.js
  front end in the same process.

## Proof kind and setup

- Kind: api (card `harness/contrib/pack-api.md`), with the database rows compared on both sides.
- Original: built from the pinned commit's `backend/` exactly as the express-to-* proofs build it (`npm install
  --omit=dev` from its `package.json`; the folder has no lock file, so the versions inside its ranges are the ones the
  build resolves; the stack probes record them), started with `node index.js` on Node 22, its own Postgres 17 from a
  clean `--tmpfs` data directory per reset, `DEV_DB_*`, `JWT_KEY` and `PORT` set. No source change.
- Port: the same Express 5 application with the same routes, middleware, controllers' statement order, JWT, bcrypt,
  cors and error handler; Sequelize and `pg-hstore` are replaced by Drizzle ORM 0.45 on the same `pg` driver, in
  CommonJS. The database stays Postgres 17 and the schema stays the one `sequelize.sync()` creates (table and column
  names, types, nullability, defaults, primary keys, foreign keys with their ON DELETE / ON UPDATE actions, indexes).
  The port creates it with Drizzle's migrator from a committed migration, which also keeps its own bookkeeping table in
  the schema `drizzle` (outside the compared `public` schema).
- How much raw SQL: Drizzle's query builder by default. The `sql` template is allowed only where the SQL Sequelize sends
  decides an answer (row order of a join with no ORDER BY, `LIMIT NaN`, WHERE values written inline so that a value of
  the wrong type fails in Postgres with the same message); each such place is listed in `proof/PORT-LOG.md` with the
  count of builder and `sql` queries, so the result can be read for what it is.
- No clock or random seed: ids, timestamps and tokens are masked by the comparator (timestamps keep their shape).
- Corpus, the same as the express-to-axum proof of this original, imported, never copied: the RealWorld conformance
  collection (Bruno, pinned spec commit), the `flow/` requests of `examples/api-express-to-fastify`, the `edge/` and
  `cors/` requests of `examples/api-express-to-go` and the `quirks/` requests of `examples/api-express-to-axum` (with
  `examples/adapters/config-requests`); this proof's own `orm/` requests (below); the generated probes; and the access
  matrix with a second user. The header list is the Go lane's (content-type, CORS headers, `vary` and the rest).

## What will be compared

<!-- One row per request group (api) or per state (web, app). At least three rows. Errors, empty lists and signed-out
states count: they are where ports differ. -->

| Id | Request or state | How it is reached | Why it matters |
|---|---|---|---|
| users | register, login, current user, update user (bio, image, email, password, wrong types) | Bruno `auth`, `flow/01` to `flow/06`, `quirks/11`, `quirks/12`, `quirks/15`, `orm/` user requests | the user serializer (`toJSON` drops id, password, timestamps), WHERE values of the wrong type, Sequelize's `string violation` on save, the always-run password hash |
| articles | create with and without tags, same title twice, read, update (slug from the new title), delete by author and by another user | Bruno `articles`, `flow/07` to `flow/10`, `flow/23`, `flow/24`, `flow/28` to `flow/30`, `quirks/06`, `quirks/07`, `quirks/22`, `orm/` | the eager includes (`tagList`, `author` without `email`), the partial write when `tagList` is not iterable (no transaction), slug recomputed on a new title |
| lists | list with tag, author and favourited filters, limit and offset forms, feed | Bruno, `flow/11` to `flow/13`, `flow/15`, `flow/18`, `quirks/09`, `quirks/10`, `edge/`, `orm/` | `findAndCountAll` (count of article-tag rows), the subquery-with-LIMIT shape, `LIMIT NaN`, `getFavorites` with the through table dropped from the answer, row order |
| tag order | tags of one article read back | `flow/09`, `orm/` (tags created in non-alphabetical order) | `getTagList()` has no ORDER BY: the order Postgres returns for Sequelize's join |
| favourites and follows | favourite, favourite again, unfavourite, follow, follow twice, unfollow, profile | `flow/14`, `flow/16`, `flow/17`, `flow/25`, `flow/26`, `quirks/23` to `quirks/26`, `orm/` | `add*`/`remove*` of a belongsToMany look first, so a second add is a no-op; counts recounted |
| comments | create, list with two or more comments, delete by another user and by the author, unknown and out-of-range ids | Bruno `comments`, `flow/19` to `flow/22`, `quirks/17`, `orm/` | `getComments` has no ORDER BY; `findByPk` with a value Postgres cannot read as an integer |
| tags | all tags before and after article deletes | Bruno `tags`, `flow/27`, `orm/` | `Tag.findAll()` order; tags stay after their articles are gone |
| protocol | unknown route, malformed JSON, CORS, HEAD, OPTIONS, case-insensitive paths, trailing slash | `quirks/`, `edge/`, `cors/` | the layers the port keeps unchanged around the data layer |
| errors and probes | missing or garbage token, wrong field types, unknown ids, pagination extremes, unsupported methods | generated probes | Postgres and Sequelize error texts in 500 bodies |
| signed out | every GET as anonymous and as a second user | access matrix | no new open door |
| database rows | users, articles (with their tags), comments, follows, favourites, tags after the run | the six logical tables of the express-to-axum proof | what was written, including the partial writes |
| database schema | columns (type, length, nullability, default), indexes, foreign keys (referenced table, ON UPDATE, ON DELETE) of the `public` schema | three logical tables read from `information_schema` and `pg_catalog` | "same schema" is checked, not assumed: naming (camelCase quoted columns, `TagList`), cascades, serial defaults |
| timestamps | per table: rows whose `updatedAt` is after `createdAt`, rows with sub-millisecond time, rows whose `updatedAt` is before `createdAt` (Users, Comments) | one logical table of counts | Sequelize writes JavaScript Dates (milliseconds) and bumps `updatedAt` on save; Drizzle does neither on its own |

## Pass criteria

<!-- Fixed now, before any result. The project's default thresholds, never wider ones. -->

- Every item of the report passes at the default comparator settings (`failOn: any`): no high, medium or low finding.
- One waiver, the one every Express proof of this original carries, fixed now with the same id, match and reason:
  `corpus-cascade-both-sides` (the RealWorld collection creates articles without `tagList`, the original answers 500,
  so their slugs and comment ids are never captured on either side; both sides get the same placeholder). No other
  waiver and no normalisation added for this proof (no `mask`, `ignore` or `sortArrays`).
- Noise floor: 0 requests differ between two runs of the original.
- A scout run before the port, with the original on both sides, must give no finding and a noise floor of 0; anything
  else is a rig fault, fixed before the port starts.
- At least 10 planted defects (`examples/api-sequelize-to-drizzle/rig/mutants.json`), each run on its own with
  `scripts/api-proof/mutants.mjs` on a hosted runner after a clean baseline; every miss written down with its reason in
  `proof/DEFECTS.md`. Predictions, fixed now:

  | Planted defect | Predicted | Why |
  |---|---|---|
  | eager include dropped: a single article is read without its `author` join | caught | every article answer has `author` |
  | `attributes: { exclude: ["email"] }` lost: the author join selects `email` | caught | `author.email` appears in article answers |
  | serializer lost: a user answer keeps `id` and `password` (no `toJSON` override) | caught | every user answer |
  | tags of an article read with an ORDER BY name (Sequelize sends none) | caught | the `orm/` article whose new tags are created in non-alphabetical order |
  | comments listed with an ORDER BY `createdAt` DESC (Sequelize sends none) | caught | the `orm/` article with two comments |
  | `articlesCount` counts distinct articles instead of Sequelize's joined article-tag rows | caught | lists of articles with two or more tags |
  | a second favourite inserted without looking first (no `hasUser`, no `onConflictDoNothing`) | caught | `quirks/24` answers 500 on the primary key |
  | Drizzle's wrapped error reaches the error handler (`Failed query: ...` instead of the driver's message) | caught | every 500 that comes from Postgres, for example `LIMIT NaN` |
  | WHERE values bound as parameters instead of written inline the way Sequelize writes them | caught | a number sent as email or username fails in Postgres in the original and not in the port |
  | `limit` and `offset` passed through `.limit()` / `.offset()` (bound) instead of Sequelize's inline `LIMIT NaN` | caught | probes with a limit that is not a number |
  | `TagList` foreign key without ON DELETE CASCADE | caught | `flow/29` deletes an article that still has tags; the schema table reads `on_delete` |
  | columns named in snake_case (Drizzle `casing: "snake_case"`, no explicit column names) | caught | the schema table |
  | `createdAt` and `updatedAt` written by Postgres `now()` (`defaultNow()`, microseconds) instead of a JavaScript Date | caught | the timestamps table (sub-millisecond rows); responses alone would not show it |
  | `updatedAt` not bumped when a user is updated | caught | the timestamps table (`Users` rows updated) |
  | `updatedAt` not bumped when an article is updated | missed | timestamps are masked to their shape in answers, and the timestamps table has no article row because Sequelize's unawaited `setAuthor` makes an article's `updatedAt` after `createdAt` by 0 or a few ms |
  | article create wrapped in a transaction that rolls back when the tag loop fails | caught | the original leaves the author-less article in the table; the next lists show it |
  | slug not recomputed when an update sends a new title | caught | the `orm/` read of the new slug |

- The verdict comes from a hosted run (`API proof (hosted)`), first on the branch, then from `main` for the ledger.

## Not compared

- Sequelize features this original does not use, so nothing here proves their port: model hooks (`beforeCreate`
  hashing, slugs: this original hashes and slugs in its controllers, which the port keeps), default and named scopes,
  `paranoid` soft delete, `underscored` naming, transactions, validations on models, virtual fields, `sync({ alter })`
  against an existing database with older tables.
- `sync({ alter: true })` itself: every reset starts from an empty database, so the port's migration is compared with
  the tables `sync` creates, not with what `alter` would change in a database made by an earlier version.
- The migrator's bookkeeping schema `drizzle` (only `public` is read).
- Load, latency and concurrency (requests are sent one at a time; the original's unawaited `article.setAuthor(...)`
  races with the next statement and that race is not exercised beyond what single requests show).
- Exact values of ids, timestamps and tokens (masked); JSON key order inside a body (bodies are compared parsed);
  headers outside the configured list.
- The original's production mode (`NODE_ENV=production` serves `../frontend/dist`, which this backend-only build
  does not have; both sides run in development mode, as in the other proofs of this original).

## Amendments

<!-- Empty until the port starts. Each change after that: date, what changed, why. Never change a criterion to fit a result. -->

1. 23 Dec 2026, after the scored defect run 51390621608: the prediction "tags of an article read with an ORDER BY name
   ... caught" was wrong. The original's `getTagList()` join already comes back in name order (the `orm/` answers of
   the original list `alpha`, `mid`, `zeta` after a create that sent `zeta`, `alpha`, `mid`), so the planted ORDER BY
   changes no answer on this data. The row stays in DEFECTS.md as missed with this reason; the prediction table above
   is unchanged.
