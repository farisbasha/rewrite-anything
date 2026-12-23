# Pre-registration: mongoose-to-prisma

Write this file before any port file exists and commit it on its own: `rwa pack done mongoose-to-prisma` checks that its commit
comes before the first port commit. After the port starts, never edit a section above "Amendments": add an amendment
instead. Cards: `harness/contrib/pack/1-original.md` and `harness/contrib/pack/2-prereg.md`.

## Application

<!-- The original application, as it is upstream. Keep every line. -->

- Repository: https://github.com/gothinkster/node-express-realworld-example-app
- Commit: ba04b70c31af81ca7935096740a6e083563b3a4a (31 Jan 2018, the last commit before the repository moved to Nx and
  Prisma in Dec 2023)
- Licence: ISC, declared in `package.json` ("license": "ISC") at that commit. The repository has no LICENSE file, at that
  commit or today; the port carries the original's notice in `port/LICENSE-original` and says so.
- What it is and who uses it: the reference RealWorld (Conduit) backend on Express 4.13 and Mongoose 4.4.10 (MongoDB),
  the one the RealWorld project linked for Node; 3,799 stars and 1,885 forks on 23 Dec 2026.
- Size: 19 endpoints (register, login, current user, update user; profile, follow, unfollow; article list with tag,
  author and favourited filters, feed, create, read, update, delete; favourite, unfavourite; comments list, create,
  delete; tags) plus the JSON 404 of unknown routes.
- Candidates you looked at and why you did not use them: hagopj13/node-express-boilerplate (Express + Mongoose, MIT,
  7,665 stars; not a RealWorld API, its password-reset flow needs a mail server, and its corpus would start from zero);
  TonyMckes/conduit-realworld-example-app (the original of the express-to-* packs, but Sequelize on Postgres, not
  Mongoose); tranvanhiep/express-mongo-conduit (MIT, 1 star) and deepjs-net/node-express-realworld-example-app (MIT,
  2 stars, a copy of this original): too little real use.

## Proof kind and setup

- Kind: api (card `harness/contrib/pack-api.md`). Responses are compared through the HTTP API only. There is no MongoDB
  database adapter in rewrite-anything yet, so the stored documents are not compared (see "Not compared").
- Original: built from the pinned commit with its committed `yarn.lock` (`--frozen-lockfile`, production dependencies),
  started with `node app.js` on Node 22 with `NODE_ENV=production`, `MONGODB_URI`, `SECRET` and `PORT` (production is
  the only mode in which it reads `MONGODB_URI`; its error handler then leaves the stack out). Setup changes, no source
  change: Node 22 (the original names no engine; the port needs Node 18.18+ for Prisma, and the same Node major keeps
  the V8 error texts in the 500 bodies alike); its own MongoDB 3.4.24, standalone, from a clean `--tmpfs` data dir per
  reset.
- Why MongoDB 3.4 for the original: Mongoose 4.4 sends `$pushAll` for every array push, which MongoDB removed in 3.6. On
  MongoDB 4.4 every favourite, follow and comment answered 500 "Unknown modifier: $pushAll" (scout run 51343108898). 3.4
  is the newest server the original works on. With 3.4 on both sides, the original against itself matched 447/447 items
  with a noise floor of 0/428 (scout run 51345131598, port folder = the original copied unchanged).
- Port: the same Express 4.13 application and the same middleware, JWT, passport, slug and crypto code at the same
  versions; Mongoose and mongoose-unique-validator are replaced by Prisma ORM 6.19.3 with its MongoDB connector (Prisma
  7 has no MongoDB connector; Prisma 8's is early access). The port's MongoDB is 8.0.40 as a one-member replica set
  (Prisma needs a replica set; 8.0 is inside Prisma 6's 4.2+ range). The database stays MongoDB: no move to SQL.
  So the port also crosses MongoDB 3.4 to 8.0; where the server's answers changed between them (for example the order of
  `distinct`), the original's answers are the reference.
- No clock or random seed: ids, timestamps and tokens are masked by the comparator (timestamps keep their shape); the
  random slug suffix is masked because every slug the corpus uses is captured per side.
- Corpus: this proof's own requests in `examples/api-mongoose-to-prisma/mongoose-vs-prisma.api.json` (`users/`,
  `profiles/`, `articles/`, `lists/`, `favorites/`, `feed/`, `comments/`, `tags/`, `delete/`, `protocol/`), the generated
  probes, and the access matrix with a second user. The RealWorld conformance collection (Bruno) and the shared corpora
  `examples/corpora/realworld-edges.api.json` and `realworld-lists.api.json` are not imported: every user they register
  has an underscore in its name (`art_{{uid}}`, `casey_{{uid}}`), which this original refuses (`/^[a-zA-Z0-9]+$/`, 422 "is
  invalid"), so every request after the registration would be a signed-out cascade on both sides. This proof's requests
  cover the same ground with alphanumeric names.

## What will be compared

<!-- One row per request group (api) or per state (web, app). At least three rows. Errors, empty lists and signed-out
states count: they are where ports differ. -->

| Id | Request or state | How it is reached | Why it matters |
|---|---|---|---|
| users | register, login, current user, update user, password change | `users/01` to `users/39` | `lowercase` setters, `required`/`match` messages, mongoose-unique-validator's 422 "is already taken." (not the E11000 of the unique index), String casts (number, array, object), the password hash set in `setPassword` and checked by a login after a change, `bio` absent against `null` |
| profiles | get, follow twice, follow self, unfollow, unknown user, case of the name | `profiles/01` to `profiles/13` | `following` array pushes and pulls; default image; absent `bio` |
| articles | create with and without tags, same title twice, client-sent `slug`/`favoritesCount`/`tagList`/`createdAt`, read, update, update without `article` | `articles/01` to `articles/30` | `pre('validate')` slug with its random suffix, `default: 0`, mass assignment through `new Article(body)`, Number/Array casts, the request the original leaves hanging |
| lists | list with tag, author, favourited filters, limit and offset forms | `lists/01` to `lists/25`, `favorites/06`, `favorites/07`, `favorites/13` | sort by `createdAt` desc, Mongo `limit`/`skip` semantics (0, negative, fraction, `NaN`), an unknown author that drops the filter, populate of the author |
| feed | followed authors, paging, empty, signed out | `feed/01` to `feed/05`, `delete/09` | no sort: natural order |
| favourites | favourite twice, by two users, unfavourite twice, unknown article | `favorites/01` to `favorites/12` | `favoritesCount` recounted from users, `favorited` per caller |
| comments | create, list sorted desc, no body, wrong body type, delete by another user and by the author, invalid and unknown ids | `comments/01` to `comments/20` | nested populate (comments, then their authors), the 500 "Cast to ObjectId failed" of an invalid id |
| tags | all tags before and after deletes | `tags/01`, `delete/07`, `protocol/08` | the order MongoDB 3.4's `distinct` returns |
| delete | not author, signed out, delete, read and delete again | `delete/01` to `delete/08` | 403/404 texts, comments left behind |
| protocol | unknown route, malformed JSON, form and text bodies, `X-HTTP-Method-Override`, CORS preflight, HEAD, trailing slash, wrong method | `protocol/01` to `protocol/12` | layers the port keeps unchanged around the data layer |
| errors and probes | missing or garbage token, Bearer scheme, empty, `null` and bad JSON bodies, wrong content types, wrong field types, unknown ids, pagination extremes, unsupported methods | generated probes | cast and validation answers where ports differ most |
| signed out | every GET as anonymous and as a second user | access matrix | no new open door |

## Pass criteria

<!-- Fixed now, before any result. The project's default thresholds, never wider ones. -->

- Every item of the report passes at the default comparator settings (`failOn: any`): no high, medium or low finding.
- No waiver, no normalisation added for this proof (no `mask`, `ignore` or `sortArrays`).
- Noise floor: 0 requests differ between two runs of the original.
- At least 10 planted defects (`examples/api-mongoose-to-prisma/rig/mutants.json`), each run on its own with
  `scripts/api-proof/mutants.mjs` on a hosted runner after a clean baseline; every miss written down with its reason in
  `proof/DEFECTS.md`. Predictions, fixed now:

  | Planted defect | Predicted | Why |
  |---|---|---|
  | populate dropped: an article's author is not loaded, the response has no author profile | caught | every article answer has `author` |
  | default lost: `favoritesCount` written without its default (`null` instead of 0) | caught | create and list answers show it |
  | absent becomes null: an unset `bio` read back through Prisma's typed client as `null` | caught | register and profile answers have no `bio` key |
  | unique error from the index: the pre-check is dropped and Prisma's P2002 reaches the error handler | caught | `users/04`, `users/05` and `articles/07` expect 422 |
  | unique message without the full stop ("is already taken") for users | caught | exact text |
  | lowercase setter dropped on `username` | caught | `users/03` registers `Cy{{uid}}` |
  | password change ignored (`setPassword` not called on update) | caught | `users/33` logs in with the new password |
  | slug without the random suffix | caught | `articles/03` reuses a title: the port answers 422 where the original creates |
  | list sorted by `createdAt` ascending | caught | lists of several articles |
  | negative `limit` passed to Prisma `take` (which then reads from the end) | caught | `lists/14` |
  | tags from the new server's `distinct` (sorted) instead of the original's order | caught | `tags/01` |
  | an `updatedAt` not refreshed by an update | missed | timestamps are masked to their shape |
  | an ObjectId sent in a different string form (upper-case hex) | missed | values under `id` keys are masked |
  | `createdAt` truncated to whole seconds | missed | the shape `.999Z` stays and no request depends on the order within one second |
  | the hanging update (`articles/27`) answered with a 500 | caught | the original gives no answer within the timeout |

- The verdict comes from a hosted run (`API proof (hosted)`), first on the branch, then from `main` for the ledger.

## Not compared

- The stored documents: there is no MongoDB database adapter, so nothing reads the collections after the run. A port
  that writes different documents but answers alike passes (for example `__v`, index names, a hash stored differently but
  checked alike, orphaned comments after an article delete).
- Differences between MongoDB 3.4 and 8.0 that the API does not show.
- Load, latency and concurrency (requests are sent one at a time; mongoose-unique-validator's check-then-insert race is
  not exercised).
- Headers outside the comparator's default list; JSON key order inside a body (bodies are compared parsed); the exact
  values of ids, timestamps and tokens (masked).
- The original's development mode (`NODE_ENV` other than production: stack traces in error bodies, a fixed
  `localhost` database).

## Amendments

<!-- Empty until the port starts. Each change after that: date, what changed, why. Never change a criterion to fit a result. -->

1. 23 Dec 2026, after the scored defect run 51354520606: the prediction "negative `limit` passed to Prisma `take`" assumed
   the port reads lists with the typed client's `take`. The port reads them with `findRaw`, and the planted patch passed
   the negative limit to `findRaw`, which MongoDB answers like the original's driver. The row stays in DEFECTS.md as
   missed with this reason; the prediction table above is unchanged.
2. 24 Dec 2026, before merging the port's dependency bump: the port's `yarn.lock` takes the in-range fixes of the open
   Dependabot alerts (async, extend, is-my-json-valid, jws, jsonpointer, lodash 4, moment, on-headers, qs 6.0, sshpk,
   stringstream and the entries they pull in; lockfile only, each inside its range and major) and `morgan` moves from
   1.7.0 to 1.12.1 (the Dependabot bump, same major). This departs from the pass criterion "every other dependency at the
   original's locked version" for those packages. Not taken: `body-parser` 1.20.9 (Dependabot #1056) changes the error
   body for a JSON `null` body (`Unexpected token 'n', "null" is not valid JSON` against the original's `Unexpected token
   n`): branch run 51407137634 gave 445 of 457, 12 low findings, all of that wording; the port keeps 1.15.0. Majors
   (express-jwt, jsonwebtoken, ejs 3, mongoose) and exact pins without an in-range fix stay at the original's versions.
