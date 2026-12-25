# Proof

- Report: [proof-report.v0.json](../../../examples/api-prisma7-to-prisma8/results/proof-report.v0.json) (schema v0;
  check it with `rwa report validate <file>`).
- Board: [report.html](../../../examples/api-prisma7-to-prisma8/results/report.html).
- Agent file: `findings.json`, next to them.

They come from the hosted workflow "API proof (hosted)" from `main`, on a GitHub-hosted ubuntu runner: ledger run
[51448599010](https://github.com/farisbasha/rewrite-anything/actions/runs/51448599010) (judge and port commit 24776e60,
Node 22.24.0 and Prisma 8.0.1 in the run's stack), 23 Dec 2026.

The branch run before the merge gave the same numbers: 51419482166 (`pack/prisma7-to-prisma8` at 0281d41).

Status: computed from the proof ledger, never written here. See
[the style guide](https://github.com/farisbasha/rewrite-anything/blob/main/docs/packs/STYLE.md).

## Result

**285 of 285 items pass** at the default thresholds (`failOn: any`), with 0 findings and no waiver. The items are:

- 243 requests: 91 written for this app (PREREG) and 152 generated probes;
- 37 access-matrix rows (17 write trials per run, each after its own reset);
- 5 database tables read after the run on both sides: users, posts, and the schema's columns, indexes and constraints.

Noise floor: 0 of 243 requests differ between two runs of the original. The original's statuses over the 243 requests:
156 × 200, 52 × 500, 30 × 404, 5 × 400.

Both sides start from the database the original's own Prisma 7.0.0 CLI creates and seeds on PostgreSQL 17.7; the port
signs it and `db migrate` finds nothing to do. The first branch run (51406350168) passed 279 of 285: the access matrix
had sent the first sign-up twice, so `ann_id` was never captured (PREREG amendment 2).

Planted defects: **12 of 14 caught** in hosted run
[51419489704](https://github.com/farisbasha/rewrite-anything/actions/runs/51419489704). One miss was predicted
(read-then-write `increment`: no concurrency); `deploy-without-sign` was predicted caught and is missed, because Prisma
8's `db migrate` signs a matching unsigned database itself. Details in [DEFECTS.md](DEFECTS.md).

## Not covered

- Concurrency: requests are sent one at a time, so a lost update (`increment` as read then write) is not seen.
- Timestamps in answers are masked to their shape; `updatedAt` is checked only through the stored facts (refreshed,
  millisecond precision, plausible), not its value.
- JSON key order inside a body (Prisma 8 returns rows with keys in another order than Prisma 7; bodies are compared
  parsed), and headers outside the comparator's default list.
- Prisma 8's own tables (`prisma` schema) and `_prisma_migrations` are not compared.
- A database that drifted from `schema.prisma` before the upgrade, more than one existing database, and rolling back.
- Features the sample does not use: `$extends`, read replicas, raw SQL, `mode: 'insensitive'`, transactions,
  `upsert`, relations other than one-to-many, enums, JSON columns.
- Other databases: Prisma 8 is Early Access on MySQL, MariaDB, SQLite and MongoDB; only PostgreSQL was run.
- Other applications: one sample, Prisma's own Express example with 9 endpoints and 2 models.
