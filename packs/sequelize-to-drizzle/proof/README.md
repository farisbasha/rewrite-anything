# Proof

- Report: [proof-report.v0.json](../../../examples/api-sequelize-to-drizzle/results/proof-report.v0.json) (schema v0;
  check it with `rwa report validate <file>`).
- Board: [report.html](../../../examples/api-sequelize-to-drizzle/results/report.html).
- Agent file: `findings.json`, next to them.

They come from the hosted workflow "API proof (hosted)" from `main`, on a GitHub-hosted ubuntu runner: ledger run
[51400929920](https://github.com/farisbasha/rewrite-anything/actions/runs/51400929920) (judge and port commit 0e13a477,
Drizzle ORM 0.45.4, Express 5.3.0, pg 8.23.1 and Node 22 in the run's stack). Its entry is
`sequelize-to-drizzle/2026-12-23-51400929920` on the `proofs` branch.

The branch runs before the merge gave the same numbers: 51390670055 (with the noise run) and 51388913103
(`--noise-runs 0`).

Status: computed from the proof ledger, never written here. See
[the style guide](https://github.com/farisbasha/rewrite-anything/blob/main/docs/packs/STYLE.md).

## Result

**754 of 754 items pass** at the default thresholds (`failOn: any`), with 0 findings. The items are:

- 721 requests: 157 of the RealWorld collection, 121 imported from the other Express proofs of this original (`flow/`,
  `edge/`, `cors/`, `quirks/`), 21 written for this proof (`orm/`) and 422 generated probes;
- 10 database tables: six of rows, three of schema (29 columns, 7 indexes, 9 foreign keys) and one of timestamps;
- 23 access-matrix rows.

One waiver, fixed in PREREG and shared with every Express proof of this original: `corpus-cascade-both-sides`, 22
items. Noise floor: 0 of 721 requests differ between two runs of the original. The original's statuses over the 721
requests: 209 × 404, 208 × 500, 155 × 200, 84 × 401, 41 × 201, 17 × 422, 4 × 204, 3 × 403.

Before the port, scout run 51386609961 (the original on both sides) gave 754 of 754 with noise 0 of 721. The first run
of the port, 51388913103 (`--noise-runs 0`), gave 754 of 754.

Planted defects: **15 of 17 caught** in hosted run
[51390621608](https://github.com/farisbasha/rewrite-anything/actions/runs/51390621608). `article-updatedat-not-bumped`
was predicted missed and is missed; `tags-ordered-by-name` was predicted caught and is missed (the original's join
already returns the tags in name order, PREREG amendment 1). Four defects are caught only through the database
comparison. Details in [DEFECTS.md](DEFECTS.md).

## Not covered

- Sequelize features the sample does not use: hooks, scopes, `paranoid` soft delete, `underscored` naming, model
  validations beyond the string check, transactions. No rule of this pack covers them yet.
- `sync({ alter: true })` against a database made by an older version of the models: every reset starts empty.
- An article's stored `updatedAt` (no Articles row in the timestamps table, because the original's unawaited
  `setAuthor()` makes it nondeterministic); the order of tags when Postgres would choose another plan for the join.
- MySQL, SQLite and other dialects: one Postgres 17 sample.
- Load, latency and concurrency: requests are sent one at a time.
- Headers outside the configured list, JSON key order inside a body, and the exact values of ids, timestamps and
  tokens (masked to their shape).
- The migrator's bookkeeping schema `drizzle` (only `public` is compared).
