# Proof

- Report: [proof-report.v0.json](../../../examples/api-mongoose-to-prisma/results/proof-report.v0.json) (schema v0;
  check it with `rwa report validate <file>`).
- Board: [report.html](../../../examples/api-mongoose-to-prisma/results/report.html).
- Agent file: `findings.json`, next to them.

They come from the hosted workflow "API proof (hosted)" from `main`, on a GitHub-hosted ubuntu runner: ledger run
[51367784212](https://github.com/farisbasha/rewrite-anything/actions/runs/51367784212) (judge and port commit e06d33ca, Prisma 6.19.3 and Node 22.24.0 in the run's stack). Its entry is
`mongoose-to-prisma/2026-12-23-51367784212` on the `proofs` branch.

The branch runs before the merge gave the same numbers: 51359778134 (the pull request's head) and 51352178942 (the
port's final code, before the docs and the Prisma stack probe).

Status: computed from the proof ledger, never written here. See
[the style guide](https://github.com/farisbasha/rewrite-anything/blob/main/docs/packs/STYLE.md).

## Result

**457 of 457 items pass** at the default thresholds (`failOn: any`), with 0 findings and no waiver. The items are:

- 438 requests: 167 written for this app (PREREG) and 271 generated probes;
- 19 access-matrix rows.

Noise floor: 0 of 438 requests differ between two runs of the original. The original's statuses over the 438 requests:
151 × 200, 129 × 404, 47 × 401, 40 × 500, 28 × 422, 25 × 400, 9 × 403, 4 × 204, and 5 requests the original never
answers (chains without `.catch`, PORT-LOG entry 9), which the port leaves open as well.

The original runs Mongoose 4.4.10 on MongoDB 3.4.24 and the port Prisma 6.19.3 on MongoDB 8.0.40, both on Node 22. The
two earlier branch runs failed: 51348480748 never started the port's database (PORT-LOG entry 10) and 51349929765 passed
453 of 457 (a 12-character comment id, PORT-LOG entry 11).

Planted defects: **12 of 15 caught** in hosted run
[51354520606](https://github.com/farisbasha/rewrite-anything/actions/runs/51354520606). Two misses were predicted
(`updatedAt` not refreshed, upper-case ids: both masked). `negative-limit-passed` was predicted caught and is missed,
because the planted patch did not change behaviour; `created-at-whole-seconds` was predicted missed and is caught.
Details in [DEFECTS.md](DEFECTS.md).

## Not covered

- **The stored documents.** rewrite-anything has no MongoDB database adapter yet, so nothing reads the collections after
  the run. A port that writes different documents but answers alike passes: `__v` (written as 0, never incremented),
  index names, a hash stored differently but checked alike, comments left behind after an article delete.
- Request bodies the corpus does not send: an article with `_id`, `comments` or `__v` (the original stores them, the
  port ignores them), a query operator object as the login email (the original runs it as a query, the port answers the
  cast 500), `tagList` holding `null` (Prisma lists cannot hold `null`).
- Differences between MongoDB 3.4 and 8.0 that the API does not show.
- Load, latency and concurrency: requests are sent one at a time; the unique-validator's check-then-insert race is not
  exercised.
- Headers outside the comparator's default list, JSON key order inside a body, and the exact values of ids, timestamps
  and tokens (masked to their shape).
- The original's development mode (`NODE_ENV` other than production).
- Other applications: one sample. A second candidate with Mongoose 5 or newer (no `$pushAll`, so both sides could run
  the same MongoDB) would test the casts and messages of a newer Mongoose.
