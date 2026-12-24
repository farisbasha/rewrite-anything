# Proof

- Report: [proof-report.v0.json](../../../examples/api-typeorm-to-prisma/results/proof-report.v0.json) (schema v0;
  check it with `rwa report validate <file>`).
- Board: [report.html](../../../examples/api-typeorm-to-prisma/results/report.html).
- Agent file: `findings.json`, next to them.

They come from the hosted workflow "API proof (hosted)" on the pack branch, on a GitHub-hosted ubuntu runner: run
[51517652456](https://github.com/farisbasha/rewrite-anything/actions/runs/51517652456) (judge and port commit f9a07e2f,
Prisma ORM 8.0.1, NestJS 11.1.18, pg 8.23.1 and Node 24.14.1 in the run's stack). A run from `main` replaces them for
the ledger.

Status: computed from the proof ledger, never written here. See
[the style guide](https://github.com/farisbasha/rewrite-anything/blob/main/docs/packs/STYLE.md).

## Result

**365 of 365 items pass** at the default thresholds (`failOn: any`), with 0 findings and no waiver. The items are:

- 342 requests: 116 written for this proof (`auth/`, `files/`, `admin/`, `access/`, `protocol/`) and 226 generated
  probes;
- 11 database tables: six of rows (users, user ids, sessions, files, roles, statuses), four of schema (columns with
  position, indexes, constraints, extensions) and one of timestamps;
- 12 access-matrix rows.

Noise floor: 0 of 342 requests differ between two runs of the original. The original's statuses over the 342
requests: 97 × 200, 71 × 422, 68 × 401, 39 × 404, 25 × 400, 22 × 500, 13 × 204, 4 × 201, 3 × 403.

Before the port, scout run 51449244859 (the original on both sides) gave 365 of 365 with noise 0 of 342 (the first
scout, 51447705164, did not start: PREREG amendment 1). On a local macOS machine, the same corpus against two local servers went
from 341 of 363 (13 high findings) to 355 of 363 during the port (PORT-LOG entries 12 and 14).

Planted defects: **15 of 16 caught** in hosted run
[51517996418](https://github.com/farisbasha/rewrite-anything/actions/runs/51517996418); the one miss,
`refresh-skips-deleted-session`, was predicted. Five defects are caught only through the database comparison (two by
the timestamps table, three by the schema tables). One pre-registered defect could not be planted (PREREG amendment
4). Details in [DEFECTS.md](DEFECTS.md).

## Not covered

- TypeORM features the sample does not use: transactions, relation cascades, lazy relations, listeners other than
  `@AfterLoad`, query builders and raw queries, naming strategies, native enums, many-to-many join tables. No rule of
  this pack covers them yet.
- The four social logins (they need real provider tokens), mail contents and the reset-password success path
  (PREREG, "Not compared").
- Whether a logged-out session's hash is rotated by a refresh (planted defect `refresh-skips-deleted-session`).
- A port whose contract and migration both use Prisma ORM's `temporal.*` types (`timestamptz(3)`): the pre-registered
  defect could not be planted as one edit (PREREG amendment 4); the schema columns table compares the column type, but
  no defect run shows it.
- Migrating an existing production database: every reset starts empty and both sides run their own migration; the
  port's bookkeeping schema `prisma` and the original's `migrations` table are left out.
- MySQL, SQLite and other databases: one PostgreSQL 17 sample.
- Load, latency and concurrency: requests are sent one at a time.
- Headers outside the configured list, JSON key order inside a body, and the exact values of ids, timestamps, tokens
  and hashes (masked to their shape, captured or reduced to a pattern or a bcrypt cost).
