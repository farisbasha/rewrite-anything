# Example: RealWorld (Conduit): Mongoose to Prisma

A Prisma port of a Mongoose backend, checked with `rwa prove api`. Pack: [packs/mongoose-to-prisma](../../packs/mongoose-to-prisma).

The original is [gothinkster/node-express-realworld-example-app](https://github.com/gothinkster/node-express-realworld-example-app)
at ba04b70c31af81ca7935096740a6e083563b3a4a (31 Jan 2018, the last Mongoose commit): Express 4.13, Mongoose 4.4.10,
mongoose-unique-validator 1.0.2, Passport and express-jwt, 19 endpoints. The rig clones it at run time; it is not copied
here. The port in `port/` keeps everything but the data layer and runs on Prisma ORM 6.19.3.

**Prisma version.** The port pins Prisma ORM 6.19.3 on purpose: `prisma` and `@prisma/client` are exact versions (no caret) in
`port/package.json`, which the rig installs. Since 22 Dec 2026 a plain `npm i prisma`
installs Prisma 8 (8.0.1 on npm's `latest` tag), a rebuilt ORM whose CLI has no `generate` command and whose client has
a different query API. Prisma ORM 7 has no MongoDB connector, and in Prisma 8 MongoDB is at Early Access
(`@prisma/orm-mongo` 8.0.1-ea.0, where any new version may change the package). Sources: the
[Prisma 8.0.1 release notes](https://github.com/prisma/orm/releases/tag/v8.0.1) ("Maturity levels") and the
[Prisma ORM 6 to 8 (MongoDB) guide](https://www.prisma.io/docs/guides/upgrade-prisma-orm/mongodb). Everything here was
proved on 6.19.3; moving this port to Prisma 8 is a separate change that needs its own proof.

Status: ledger run [51367784212](https://github.com/farisbasha/rewrite-anything/actions/runs/51367784212) from `main` (judge and port commit e06d33ca); its
report, board and findings are in `results/`. Details in [the pack's proof README](../../packs/mongoose-to-prisma/proof/README.md).

| old | new | items passing | findings (high / medium / low) | noise floor |
|---|---|---|---|---|
| Mongoose 4.4.10 on MongoDB 3.4.24 (standalone), Node 22 | Prisma 6.19.3 on MongoDB 8.0.40 (one-member replica set), Node 22 | 457 of 457 | 0 / 0 / 0 | 0 of 438 requests |

## What is compared

- 167 requests written for this app (`mongoose-vs-prisma.api.json`, generated from the flow the
  [PREREG](../../packs/mongoose-to-prisma/proof/PREREG.md) lists): users, profiles, articles, lists, feed, favourites,
  comments, tags, deletes and protocol requests, each with its expected side effects.
- 271 generated probes: missing, malformed and wrong-scheme tokens, empty, `null` and invalid JSON bodies, wrong
  content types, unknown ids, paging extremes.
- 19 access-matrix rows: every GET as an anonymous caller and as a second user.
- Status, the default header list and the parsed body of every answer. Ids, timestamps and tokens are masked to their
  shape. No waiver, no `mask`, `ignore` or `sortArrays`.

Not compared: the stored documents. rewrite-anything has no MongoDB database adapter yet, so nothing reads the
collections after the run. A port that stores different documents but answers alike passes.

## How the port was made

Kept unchanged: `config/`, `routes/auth.js`, `routes/index.js`, `routes/api/index.js`, the Express app and its
middleware, the packages and versions of the original's lockfile (minus Mongoose). Rewritten:

- `prisma/schema.prisma`: the three Mongoose models on the same collections (`@@map`), ObjectIds, optional fields.
- `models/schema.js` and `models/document.js`: what Mongoose did on its own. Casts with Mongoose 4.4's error texts,
  `lowercase`, `required` and `match` with their messages, the unique-validator's count and message, defaults,
  `pre('validate')`, timestamps by Mongoose 4.4's rules, reads through `findRaw` so a missing field stays missing, saves
  that write only what changed.
- `models/User.js`, `Article.js`, `Comment.js` and the routes: the same methods and control flow on Prisma, with
  explicit queries for each `populate`, the old driver's `limit`/`skip` arithmetic and MongoDB 3.4's `distinct` order.

What the runs found and how each was fixed is in the [port log](../../packs/mongoose-to-prisma/proof/PORT-LOG.md):
`$pushAll` on MongoDB 4.4 (the original moved to 3.4), the `mongosh` replica-set start, and a 12-character comment id
that the original refuses.

Known differences the corpus does not reach:

- An article body that sends `_id`, `comments` or `__v`: the original stores them through mass assignment, the port
  ignores them.
- An object with a query operator as the login email (`{"$gt": ""}`): the original runs it as a MongoDB query, the port
  answers the cast 500.
- `tagList` with `null` or `null` elements: Prisma lists cannot hold `null`.
- `__v` is written as 0 and never incremented.

## Reproduce it

Needs Docker, Node 20 or newer, git, curl and bash (see [docs/api-proofs.md](../../docs/api-proofs.md)).

```bash
npm ci && npm run build
scripts/api-proof/run.sh examples/api-mongoose-to-prisma out     # report, findings, board, logs in ./out
```

Fast loop while fixing: add `--no-probes --noise-runs 0`. Containers, network and images are named `rwa-mp-*`
and the host ports are 18381 (original) and 18382 (port). Planted defects: `rig/mutants.json`, run with
`node scripts/api-proof/mutants.mjs examples/api-mongoose-to-prisma` (results in the pack's
[DEFECTS.md](../../packs/mongoose-to-prisma/proof/DEFECTS.md)).

## Limits and licences

One application, one corpus, requests sent one at a time. The original runs on MongoDB 3.4 because Mongoose 4.4 sends
`$pushAll`, which MongoDB 3.6 removed; the port runs on 8.0 because Prisma's MongoDB connector needs 4.2 or newer and a
replica set. Licences: the original declares ISC in its `package.json` (no LICENSE file); `port/LICENSE-original` keeps
that notice. Prisma is Apache-2.0.
