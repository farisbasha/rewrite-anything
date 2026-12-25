# Example: prisma-examples `orm/express`, Prisma ORM 7 to Prisma 8

Prisma's own REST example ([prisma/prisma-examples](https://github.com/prisma/prisma-examples) `orm/express` at
b8732b161e856fd79a1822f04640c095161ab13a: Express 5.1.0, Prisma ORM 7.0.0 with `@prisma/adapter-pg`, PostgreSQL)
upgraded to Prisma 8.0.1, checked with `rwa prove api`. Pack: [packs/prisma7-to-prisma8](../../packs/prisma7-to-prisma8).

Status: ledger run [51448599010](https://github.com/farisbasha/rewrite-anything/actions/runs/51448599010) from `main`
(judge and port commit 24776e60, Node 22.24.0 and Prisma 8.0.1 in the run's stack); its report, board and findings are
in `results/`. Details in [the pack's proof README](../../packs/prisma7-to-prisma8/proof/README.md).

| old | new | items passing | findings (high / medium / low) | noise floor |
|---|---|---|---|---|
| Prisma ORM 7.0.0, Express 5.1.0, PostgreSQL 17.7 | Prisma 8.0.1, Express 5.1.0, PostgreSQL 17.7 | 285 of 285 | 0 / 0 / 0 | 0 of 243 |

## What is compared

The config [prisma7-vs-prisma8.api.json](prisma7-vs-prisma8.api.json): 91 requests written for this app over its nine
endpoints (users, posts, views, publish, drafts, feed, delete, protocol), 152 generated probes, the access matrix with
isolated write trials, and five tables read on both databases after the run (`rig/sqlq-pg.sh`): users, posts (with
facts about `updatedAt`: refreshed, millisecond precision, plausible), and the schema's columns, indexes and
constraints. No waiver.

## How the port was made

The official one-pass guide (https://www.prisma.io/docs/guides/upgrade-prisma-orm/postgresql): the Prisma 8 packages,
`prisma.config.ts` reading the unchanged `prisma/schema.prisma` through `prisma7Schema(...)`, the emitted contract in
`src/prisma/`, a baseline in `migrations/`, `src/db.ts`, and every query in `src/index.ts` and `prisma/seed.ts`
rewritten. Deploy runs `prisma db sign && prisma db migrate` before the server. Both sides start from the database the
original's own Prisma 7 CLI creates and seeds (`rig/rig.sh`, `prep_db`). What Prisma 7 decided on its own (type checks,
`NaN`, fractions, the primary-key order when paginating, negative `take`, unescaped `contains`) is written out in the
port; the pack's port log has each case.

## Reproduce it

Needs Docker, Node 20 or newer, git, curl and bash (see [docs/api-proofs.md](../../docs/api-proofs.md)).

```bash
npm ci && npm run build
scripts/api-proof/run.sh examples/api-prisma7-to-prisma8 out     # report, findings, board, logs in ./out
```

Fast loop while fixing: add `--no-probes --noise-runs 0`. Containers, network and images are named `rwa-pp-*` and the
host ports are 18411 (original) and 18412 (port). Planted defects: `node scripts/api-proof/mutants.mjs
examples/api-prisma7-to-prisma8` (patches in `rig/mutants.json`, last result in `results/mutants.json`).

## Limits and licences

What the proof does not show is listed in the pack's proof README ("Not covered"). The original is Apache-2.0 (its
`package.json` also says MIT); `port/LICENSE-original` keeps the Apache-2.0 text, and the rig clones the original at run
time.
