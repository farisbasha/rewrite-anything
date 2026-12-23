# Port log: sequelize-to-drizzle

Written while you port, not after. Each time the original surprised you, the pack was silent or wrong, or a proof run
found a difference, add one entry. Then turn the entries that will happen again into rules (card
`harness/contrib/pack/3-port.md`). `rwa pack done sequelize-to-drizzle` checks this file.

## What I read

- The original at 5e127d85, `backend/`: `index.js`, `models/*.js`, `migrations/*.js`, `controllers/*.js`,
  `helper/*.js`, `middleware/*.js`, `routes/**/*.js`, `config/config.js`, `package.json`.
- Sequelize v6 (branch `v6` on GitHub): `src/dialects/postgres/query.js` (`formatError`: 23505 becomes "Validation
  error", other codes keep the driver's message), `src/sql-string.js` (`escape`: numbers and booleans unquoted, `''`
  for a quote, `Invalid value <inspect>` for an object), `src/dialects/postgres/query-generator.js`
  (`addLimitAndOffset`: `LIMIT` and `OFFSET` written whenever not null, so `OFFSET NaN` too) and
  `src/dialects/abstract/query-generator.js` (the subquery used when a limit meets a multi-row include).
- Drizzle ORM: `drizzle-orm/src/errors.ts` (`DrizzleQueryError`, message `Failed query: ...`, the driver's error in
  `cause`), the node-postgres driver and migrator entry points.
- This repository: `harness/contrib/pack*.md`, `docs/api-proofs.md`, the express-to-axum proof of the same original
  (`examples/api-express-to-axum/port/src/db.rs` and `handlers.rs`: the Sequelize SQL of every route, taken from its
  query log, and the order of each controller's statements; `PORT-LOG.md` entries 1 to 6), and the symfony-to-laravel
  config for schema rows in the database comparison.

## Log

<!-- At least three entries. One line each is enough: what happened, the evidence (a file, a finding, a run), what you did. -->

1. The detector offered no pack from `sequelize` (`rwa detect --to drizzle` on the original: "not a target for
   Express"). Added the feature `sequelize` first (#1065), same shape as the mongoose one.
2. The original has no hooks, scopes, `paranoid` models, transactions or `underscored` naming, so the defects the
   wanted entry suggested for those cannot be planted here; PREREG lists them under "Not compared" and plants the
   equivalents this application has (includes, `toJSON`, timestamps, cascades, inline literals).
3. "Same schema" needed its own comparison: the six logical tables of the express-* proofs read rows only. Added three
   schema tables (columns with type, length, nullability, default and position; indexes; foreign keys with name and
   actions) and a timestamps table to the config before the port. Scout run 51386609961 (the original on both sides):
   754 of 754, noise 0 of 721, the 22 waived items of the shared waiver.
4. Wrote the Drizzle tables from the models and associations. Two association pairs set the same key with different
   `onDelete` (`Article.belongsTo(User)` SET NULL and `User.hasMany(Article, { onDelete: "CASCADE" })`); the one set up
   first wins (Sequelize's `mergeDefaults` keeps existing values, models load in file name order), so `Articles.userId`
   is SET NULL, as the express-to-axum `pg_dump` shows. `User.hasMany(Comment, { foreignKey: "articleId" })` is a bug of
   the original that changes nothing for the same reason. Rules `schema.05`, `schema.06`.
5. drizzle-kit names foreign keys `<table>_<col>_<ref>_<col>_fk`; Postgres named the original's `<table>_<col>_fkey`.
   Declared every key with `foreignKey({ name })` and wrote the migration with those names. The first port run
   (51388913103) matched the 9 foreign keys, 7 indexes and 29 columns. Rule `schema.07`.
6. Drizzle 0.45 wraps every driver error in `DrizzleQueryError` ("Failed query: <sql>\nparams: ..."), and the
   original's 500 bodies are `error.message`. The port unwraps `cause` at the entry of the error handler and keeps
   Sequelize's "Validation error" for a unique violation. Rules `errors.01` to `errors.03`, seeded defect
   `drizzle-error-wrapped`.
7. Sequelize writes WHERE values inline; Drizzle's `eq()` binds them. A number sent as an email makes Postgres fail in
   the original (`operator does not exist: character varying = integer`), a bound `'123'` would not. The port's
   `whereEq(column, field, value)` renders the value as Sequelize's `escape()` does and is used in the builder's
   `.where()` for every value that comes from the body, the token, the query string or the path (8 queries). Rule
   `query.07`, seeded defect `where-values-bound`.
8. The builder cannot write `LIMIT NaN` (`.limit()` binds a bigint) or Sequelize's subquery with a parenthesised
   `( "TagList" INNER JOIN "Tags")` include, and a single article's tag order comes from that join. Those three reads
   (`findOne` with includes, the list, its count) are `sql` queries in `port/db/articles.js`, built from the SQL of the
   express-to-axum port. Everything else is the query builder: 34 builder call sites against 3 `sql` queries. Rules
   `query.04` to `query.06`.
9. Getters without `order` (`getTagList()`, `getComments()`, `Tag.findAll()`) stay without `orderBy`, written with the
   same join as Sequelize's getter so Postgres picks the same plan. The `orm/` requests create tags out of alphabetical
   order and two comments. The defect run showed that the original's tag join already comes back in name order (most likely
   Postgres walks the Tags primary key), so a planted ORDER BY name is invisible here, while an ORDER BY on comments is caught. Rule
   `query.03`.
10. Drizzle has no automatic timestamps: every insert passes one `new Date()` for both columns and every save that
    changes something passes a new `updatedAt`, only for the attributes that changed (the logged user was read without
    `email`, so an email always counts as changed). Rules `write.01` to `write.03`.
11. First hosted run of the port, 51388913103 (`--noise-runs 0`): 754 of 754, no finding, the 22 waived items of the
    shared waiver. The full run with the noise run, 51390670055: see `README.md`. No fix was needed between the first
    run and the proof.
12. Planted defects, hosted run 51390621608: 15 of 17 caught, see `DEFECTS.md`. Four were first seen in the database comparison
    (timestamps table, article rows, comment rows), which is why this proof reads more than answers.
13. `npm install` is not allowed on the machine this port was written on, so no lock file could be made: the port keeps
    the original's version ranges for every shared dependency and pins `drizzle-orm` 0.45.4, and `rig/Dockerfile.new`
    installs it the way `Dockerfile.old` installs the original. The stack probes record the resolved versions
    (express 5.3.0, pg 8.23.1 in run 51388913103).

## Turned into rules

<!-- The rule ids (as in mappings/ or checklists/) that these entries became, one per line: `routing.03: from entry 2`. -->

- `pre-port.04`: from entry 2
- `pre-port.05`, `pre-port.07`, `done-when.04`: from entry 3
- `schema.05`, `schema.06`: from entry 4
- `schema.07`: from entry 5
- `errors.01`, `errors.02`, `errors.03`: from entry 6
- `query.07`, `query.08`: from entry 7
- `query.04`, `query.05`, `query.06`, `per-unit.08`: from entry 8
- `query.03`: from entries 9 and 12
- `write.01`, `write.02`, `write.03`: from entry 10

## Not turned into rules

- Entry 1 is about this repository's detector, not about ports.
- Entry 13 is a constraint of the machine the port was written on; a port with a lock file is installed with `npm ci`.
- The original's own crash texts (`toAppend.hasFollower is not a function` for an article without author,
  `Cannot read properties of null (reading 'getFavorites')` for an unknown `favorited` user) are kept in the port at the
  same statements; they are this application's quirks (`query.09` covers the one about getters).
