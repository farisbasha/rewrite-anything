# Planted defects

14 realistic Prisma 7 to Prisma 8 upgrade mistakes, written and predicted in [PREREG.md](PREREG.md) before any port
file (amendment 1 replaced the "unescaped `like`" row, which is the correct port, with its mirror `contains-escaped`).
Each is a one-place patch of the port in
[rig/mutants.json](../../../examples/api-prisma7-to-prisma8/rig/mutants.json).

**12 of 14 caught**; 13 predicted. `increment-read-then-write` was predicted missed and is missed. `deploy-without-sign`
was predicted caught and is missed: a wrong prediction about Prisma 8, not a gap of the judge (see its row).

| Id | Defect | Where | Expected finding | Result | Why missed |
|---|---|---|---|---|---|
| `increment-dropped` | the views update adds 0 instead of 1 | `port/src/index.ts` | `posts.viewCount` rows (first finding) | caught | |
| `increment-read-then-write` | `increment` rewritten as a read followed by a write | `port/src/index.ts` | none (predicted miss) | missed | Requests are sent one at a time, so no update is lost between the read and the write. |
| `search-filter-dropped` | the feed's search filter never applies | `port/src/index.ts` | `GET /feed` answers | caught | |
| `contains-as-ilike` | `contains` ported as case-insensitive `ilike` | `port/src/index.ts` | `GET /feed` answers | caught | |
| `contains-escaped` | `%`, `_` and `\` escaped in the search | `port/src/index.ts` | `GET /feed` answers | caught | |
| `views-missing-row-unchecked` | the views route answers Prisma 8's `null` for a missing post | `port/src/index.ts` | `PUT /post/999999/views` answer | caught | |
| `delete-missing-row-unchecked` | delete answers 200 `null` for a missing post | `port/src/index.ts` | `DELETE /post/:id` status | caught | |
| `include-author-dropped` | the feed no longer includes each author | `port/src/index.ts` | `GET /feed` answers (`author` missing) | caught | |
| `skip-ignored` | the feed ignores `skip` | `port/src/index.ts` | `GET /feed` answers | caught | |
| `nested-create-drops-content` | the nested post create at sign-up drops `content` | `port/src/index.ts` | `posts.content` rows | caught | |
| `deploy-without-sign` | deploy runs `prisma db migrate` without `prisma db sign` | `port/package.json` | the side fails to start, or schema rows | missed | Prisma 8.0.1's `db migrate` meets the unsigned Prisma 7 database, finds that 4 of the baseline's 5 operations already hold (postchecks), applies the remaining one and signs the database itself. Schema, rows and answers are the same as with `db sign`, so there is nothing to see. Repeated by hand (PORT-LOG entry 13); `setup.04` now says so. |
| `updatedat-timestamptz6` | `updatedAt` widened to `timestamptz(6)` and applied with `db update` | `port/package.json` | `schema_columns.data_type` | caught | |
| `updatedat-not-refreshed` | the publish update writes `updatedAt` back unchanged | `port/src/index.ts` | `posts.updated_after_created` | caught | |
| `unique-violation-409` | a duplicate email answered 409 instead of the original's 500 | `port/src/index.ts` | `POST /signup` status | caught | |

Counts of findings per defect are in [results/mutants.json](../../../examples/api-prisma7-to-prisma8/results/mutants.json).
The unmodified port was clean in the same run.

How it ran: hosted run [51419489704](https://github.com/farisbasha/rewrite-anything/actions/runs/51419489704)
("API seeded defects (hosted)", branch `pack/prisma7-to-prisma8` at 0281d41, `--no-probes --noise-runs 0`), 24 Dec 2026.
The run ends `caught 12 of 14; unexpected: deploy-without-sign` and exits 2 because of that row; the prediction was left as
registered. The first run (51406407272, before the access-matrix fix of PREREG amendment 2) gave the same 12 of 14.
