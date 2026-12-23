# Port log: mongoose-to-prisma

Written while you port, not after. Each time the original surprised you, the pack was silent or wrong, or a proof run
found a difference, add one entry. Then turn the entries that will happen again into rules (card
`harness/contrib/pack/3-port.md`). `rwa pack done mongoose-to-prisma` checks this file.

## What I read

- The original at ba04b70c: `app.js`, `config/`, `models/User.js`, `models/Article.js`, `models/Comment.js`,
  `routes/auth.js`, `routes/api/*.js`, `package.json`, `yarn.lock`.
- mongoose 4.4.10 (npm tarball): `lib/schema/string.js`, `number.js`, `date.js`, `array.js` (casts, `lowercase`),
  `lib/schematype.js` (`applySetters`, `doValidate`), `lib/document.js` (`set`, `invalidate`), `lib/schema.js`
  (`setupTimestamp`), `lib/types/array.js` (`$pushAll`), `lib/error/cast.js`; mongoose-unique-validator 1.0.2
  `index.js`; mongodb 2.1.10 (find command options).
- Prisma 6 docs: MongoDB connector (replica set, `@db.ObjectId`, `findRaw`/`aggregateRaw`/`$runCommandRaw`), supported
  databases ("MongoDB 4.2+"); Prisma 7 docs ("MongoDB support for v7 is coming ... please use Prisma ORM v6.19").
- This repository: `harness/contrib/pack*.md`, `docs/api-proofs.md`, `examples/api-express-to-fastify/`,
  `src/modes/api/normalisers/builtin.ts` and `captured.ts` (what the comparator masks).

## Log

<!-- At least three entries. One line each is enough: what happened, the evidence (a file, a finding, a run), what you did. -->

1. The shared RealWorld corpora register `art_{{uid}}`-style names; the original's username `match` (`/^[a-zA-Z0-9]+$/`)
   refuses every one of them with 422, so all later requests would be signed-out cascades. Wrote this proof's own
   alphanumeric corpus instead (PREREG, "Corpus").
2. Scout run 51343108898 (original against itself on MongoDB 4.4): every favourite, follow and comment answered 500
   "Unknown modifier: $pushAll". Mongoose 4.4 sends `$pushAll` for `array.push` (lib/types/array.js line 321); MongoDB
   removed it in 3.6. Moved the original to MongoDB 3.4.24; scout run 51345131598: 447/447, noise 0/428.
3. Prisma 7 has no MongoDB connector and Prisma 8's is early access: the port uses Prisma 6.19.3, which needs MongoDB
   4.2+ as a replica set. So the port's database is 8.0.40 (one-member replica set) while the original stays on 3.4.
4. Mongoose did all of this in JavaScript and Prisma does none of it: String/Number/Date/Array casts on assignment
   (`username: 12345` stored as "12345", `["gilr1"]` as "gilr1", `{a: 1}` a 422 "Cast to String failed for value
   \"[object Object]\" ..."), the `lowercase` setter, `required`/`match` messages, mongoose-unique-validator's count query
   ("is already taken." for users, "is already taken" for articles), `default: 0`, mass assignment through
   `new Article(req.body.article)` (a client `slug`, `favoritesCount`, `createdAt` are kept). Wrote them out in
   `port/models/schema.js` and `port/models/document.js`, every message copied from the mongoose 4.4.10 source.
5. Prisma's typed client returns `null` for a field the document does not have; the original's `toJSON` leaves such a
   field out (`users/01`: no `bio` key; `users/36`: `"bio": null` after an explicit null). Reads that become answers go
   through `findRaw` and an extended-JSON decoder; writes, counts and the unique checks use the typed client.
6. `{timestamps: true}` in mongoose 4.4 (`Schema.setupTimestamp`): a pre-save hook keeps a `createdAt` that is set and
   makes `updatedAt` equal to `createdAt` on insert, a new `Date` on every later save (even with no other change).
   The port sets both in JavaScript, not with `@default(now())`/`@updatedAt`.
7. Scout answers for list paging: `limit=abc` and `limit=0` list everything, `limit=-2` lists 2, `limit=1.5` lists 1,
   `offset=1.7` skips 1, `offset=-1` is a 500 "Skip value must be non-negative, but received: -1". That is the 2.1
   driver (negative limit = absolute value, single batch) plus the 3.4 find command (numbers cut toward zero, NaN is 0).
   Prisma's `take: -2` would instead read two rows from the end. Ported as `findWindow` in `routes/api/articles.js`.
8. `GET /api/tags` on 3.4 answers `["flying","training","dragons","Mixed Case","single","1","true"]`: neither sorted nor
   insertion order. MongoDB 3.4's distinct walks the documents in natural order, sorts each document's values (BSON
   order, strings as bytes) and keeps a value the first time it is seen; MongoDB 4.4 answered the same data sorted
   (scout run 51343108898). The port computes 3.4's order from a `findRaw` projection.
9. Routes whose Mongoose promise chain has no `.catch` (`PUT /api/articles/:slug`, the feed, `GET /api/profiles/:name`
   signed in, `DELETE .../comments/:id`): mpromise swallowed the error and the request stayed open (`articles/27`: no
   answer within 20 s). On native promises Node 22 would end the process. The port ends these chains with an empty
   `.catch` that leaves the request open.
10. Branch run 51348480748 never started the port: `mongosh` throws on `rs.status()` before `rs.initiate` (the legacy
    `mongo` shell of 3.4 returns `{ok: 0}`), so the rig's `rs.status().ok || rs.initiate(...)` never initiated the set.
    Rig fix (try/catch), no port change.
11. Branch run 51349929765: 453/457 items, noise 0/438. The 4 failures were one request and its 3 auth probes:
    `DELETE .../comments/abcdefghijkl` answers 500 "Cast to ObjectId failed" on the original, 404 on the port. My cast
    took bson's 12-byte form as valid; Mongoose 4.4 casts with `ObjectID.createFromHexString`, which wants exactly 24
    characters (and turns a non-hex pair into byte 0). Hypothesis: the port's ObjectId check is wider than the
    original's. Change: `castObjectId` follows `createFromHexString`.
    Result: branch run 51352178942, 457/457, noise 0/438.

## Turned into rules

- schema.10: from entry 2
- pre-port.04: from entry 2
- schema.08: from entry 3
- schema.09: from entry 3
- documents.01: from entry 4
- documents.02: from entry 4
- documents.05: from entry 4
- documents.06: from entry 4
- documents.07: from entry 4
- documents.12: from entry 5
- documents.08: from entry 6
- query.03: from entry 7
- query.06: from entry 8
- keep.01: from entry 9
- pre-port.07: from entry 9
- query.08: from entry 11

## Not turned into rules

- Entry 1 is about this app's corpus (its username pattern), recorded in PREREG.
- Entry 10 is about the rig's shell, not the port.
