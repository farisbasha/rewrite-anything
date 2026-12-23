# Pre-registration: express4-to-express5

Written 23 December 2026, **before any line of the port exists**. Two scout runs were dispatched on the hosted workflow from
branches that are never merged, with this pull request's rig and corpus: `express5/scout-aa` (the original, unchanged, built in
the port's place) and `express5/scout-bump` (the original with only `express` raised to `^5.3.0` in `package.json`, to let yarn
resolve the new lock). Neither result had been read when this file was written; they are named under "Amendments" once read.
Nothing was ported.

Why this pair: Express 5 keeps the API shape of Express 4, so an upgrade looks like a one-line version bump. The behaviour hides
in what changed underneath: path-to-regexp 8 rejects `*` and `?` in route strings at start, `req.query` became a getter that
parses the URL on every read (so code that writes it fails or writes into nothing), the default query parser became `simple`
(no `a[b]=c` objects), `express.json()` and `express.urlencoded()` (body-parser 2) leave `req.body` undefined when nothing was
parsed and `urlencoded` defaults to `extended: false`, rejected promises from handlers now reach the error handler, and
`res.send(status, body)`, `req.param()`, `app.del` and `res.redirect('back')` are gone. The port changes only what Express 5
needs: every other dependency stays at the original's locked version, so any difference the proof finds comes from the upgrade.

## Application

- Repository: https://github.com/hagopj13/node-express-boilerplate
- Commit: 179ae84efec61b14206d0305d941daed6c6d07f9 (the head of `master`, 12 August 2023)
- Licence: MIT, `LICENSE` at that commit (copyright 2019 Hagop Jamkojian)
- What it is and who uses it: a production-style REST API starter for Node.js, Express and MongoDB (about 7,700 stars, 2,000
  forks): JWT access and refresh tokens with passport-jwt, role rights, Joi request validation, mongoose with pagination,
  password reset and e-mail verification over SMTP (nodemailer), helmet, xss-clean, express-mongo-sanitize, compression, cors.
  Express 4.17.1 from its `yarn.lock`.
- Size: 13 endpoints (8 under `/v1/auth`, 5 under `/v1/users`), 2 roles (`user`, `admin`), 2 collections (users, tokens).
- Candidates you looked at and why you did not use them (each checked at its default branch with one grep for the Express 5
  breakers: `req.param(`, `redirect('back')`, `.del(`, `*` or `:x?` in route strings, async handlers, `send(<status>`, writes
  to `req.query`, sanitizers, body parsers):
  - typicode/json-server 0.17.4 (`78ea71375666d49145734689c097654c54f90686`, MIT, about 75,000 stars), the last Express 4
    release: rewrites `req.query` (deletes `_sort`, `_limit`... and adds the foreign key for nested routes), so it would show the
    getter change in depth, but it reaches only two of the breakers named above (the getter and the query parser); its rewrite
    rules use their own path-to-regexp 1.8, its body parser is its own `body-parser@^1`, and it has no async handler. A good
    second application of this pack.
  - danielfsousa/express-rest-boilerplate (MIT, about 2,350 stars): `body-parser` 1 used directly and async controllers with
    their own `try/catch`; nothing writes `req.query`, no wildcard route. Fewer breakers reached.
  - madhums/node-express-mongoose-demo (MIT, about 5,100 stars): server-rendered pages (web, not api), Express 4.19.
  - louislam/uptime-kuma (MIT, about 96,000 stars): `app.get("*")` in its SPA fallback and `express.json()`, but most of its API
    is socket.io, which the api proof does not replay; a monitor needs the socket setup flow first.
  - TonyMckes/conduit-realworld-example-app (the RealWorld original of five backend packs): already on Express 5.
  - gothinkster/node-express-realworld-example-app: no licence file.
  None was built or ported.

What of Express 4 it reaches, and what it does not (file and line at the pin):

| Express 5 change | Here | Expected after a bare `express@5` bump |
|---|---|---|
| path-to-regexp 8: `*` and `?` in a route string throw when the route is registered | `src/app.js`: `app.options('*', cors());` | the process exits at start: "Missing parameter name at index 1: *" |
| `req.query` is a getter, parsed again on every read; assigning it throws in strict code | `src/middlewares/validate.js`: `Object.assign(req, value)` with a `query` key (`GET /v1/users`, `reset-password`, `verify-email`); `xss-clean` 0.1.1 and `express-mongo-sanitize` 2.1.0 (both `'use strict'`) assign `req.query` on every request (`lib/index.js`, `index.js` line 104) | every request answers 500 (the sanitizer throws `TypeError` before routing); with only that fixed, 500 on every route that validates its query |
| default query parser `simple` (was `extended`, qs) | `GET /v1/users?role[$ne]=user`, `?role[]=admin`, `?name[first]=x` | other Joi messages: `"role[$ne]" is not allowed` instead of `role must be a string` |
| `express.json()` / `express.urlencoded()` leave `req.body` undefined (body-parser 2; Express 4's set `{}`) | `src/app.js` parsers; `validate()` picks `req.body`, controllers read `req.body.email` | a request without a body skips the body schema and fails later: 500 instead of 400 |
| `express.urlencoded()` defaults to `extended: false` | the original passes `{ extended: true }` | no change, the option is written out; a port that drops it changes nested form fields |
| a rejected promise from a handler goes to the error handler | every controller is wrapped in `catchAsync`, `auth()` catches its own promise | no change: both versions reach the same error handler |
| `res.send(status, body)`, `res.json(status, body)` removed (now sends the number as the body with 200) | not used | none |
| `req.param(name)` removed | not used | none |
| `app.del` removed | not used | none |
| `res.redirect('back')` / `res.location('back')` magic string removed | no redirect in the application | none |

The last four are not reached by this application: the pack's rules for them are backed by the Express migration guide and the
planted defects below only.

## Proof kind and setup

- Kind: api (`harness/contrib/pack-api.md`), the hosted workflow "API proof (hosted)" on GitHub-hosted ubuntu runners.
- Setup: [examples/api-express4-to-express5/](../../../examples/api-express4-to-express5/). The original is built from its pin by
  `rig/Dockerfile.old`: its own `yarn.lock` (yarn 1.22.22, `--frozen-lockfile --production --ignore-scripts`), Node 22, started
  with `node src/index.js` (upstream's image starts the same file with pm2). Nothing in the checkout changes. The port is built
  the same way from its own `package.json` and `yarn.lock` (the original's, with `express` raised to `^5.3.0`).
- Environment of both sides: `NODE_ENV=test` (how the original's own test suite runs it: no rate limiter on `/v1/auth`, no
  generic text for 500s, no stack in error bodies, no Swagger route), `TZ=UTC`, one JWT secret, SMTP pointed at the proof's SMTP
  sink. Each side has its own MongoDB 5.0.31 (tmpfs, host network); a reset starts a fresh database and a fresh application process.
- Seed (`rig/seed.js`, both sides): three accounts with fixed ids and creation times (admin `admin@example.test`, users
  `ben@example.test` and `cleo@example.test`), one bcrypt hash of `password1`.

## What will be compared

[express4-vs-express5.api.json](../../../examples/api-express4-to-express5/express4-vs-express5.api.json): 94 requests written for
this proof, in the order below, then the generated edge probes (`maxPerRequest` 8), the access matrix (GET, anonymous, `admin`,
`user`) and the SMTP sink.

| Id | Requests | How they are reached | Why it matters |
|---|---|---|---|
| auth | 9 | sign in as admin and ben (tokens captured); wrong password, unknown e-mail, missing field, no body, a form post, a form post with `email[first]=`, malformed JSON | body parsing defaults (no body, urlencoded `extended`), error texts of the JSON parser |
| register | 10 | a new account (dora); duplicate e-mail in other case, weak and short passwords, bad e-mail, unknown field, no body, `text/plain` body, HTML in the name, a `$gt` operator object as e-mail | `req.body` undefined after body-parser 2, xss-clean and mongo-sanitize on the body |
| tokens | 7 | refresh, reuse of a refreshed token, garbage, missing; logout, logout again, logout without body | write paths of the token collection, 401/404 texts |
| mail | 10 | forgot password (known, unknown, bad e-mail), reset password with a bad token, without a token, with the token twice; send verification (signed in, anonymous); verify e-mail with a bad token and without one | routes that validate `req.query` (the getter), outgoing mail through the sink |
| list | 18 | admin lists users: default, filter by role and name, sort by one and two keys, page 2, a page past the end, limit not a number, limit 0, an unknown key, `role[$ne]=user`, `role[]=admin`, `name[first]=Ben`, a repeated key, HTML in the query; as a user (403), anonymous (401), garbage token | the query parser and the `req.query` getter, pagination, rights |
| user | 8 | admin and ben read ben, ben reads cleo (403), unknown id (404), invalid id (400), an id with `.json`, a trailing slash, the stored name of the HTML account | path matching of `:userId`, ownership rule |
| write | 18 | admin creates (and a duplicate, a bad role, no body), a user tries to create; ben renames himself, renames cleo (403), takes cleo's e-mail, empty patch, patch without body, patch of `role`, HTML in the name; admin changes dora's name and password, dora signs in with it; ben deletes cleo (403), admin deletes hal twice; the list after the writes; dora reads herself | status codes and bodies of writes, state read back through the API |
| http | 13 | unknown route, `/`, `/v1/docs` (absent in test), a CORS preflight, OPTIONS without preflight, OPTIONS `/`, a CORS GET, HEAD, an unsupported method, upper-case path, `//v1/users`, an encoded slash in an id, a broken percent escape | router matching (case, slashes, decoding), the `*` OPTIONS route, cors and helmet headers |

## Pass criteria

- Every item of the report (requests, probes, access matrix, sink) passes at the project's default thresholds and
  normalisers: no waiver, no `mask`, `ignore` or extra normaliser in the config, `failOn: any`. A request the original answers
  is never dropped from the corpus to make the run pass.
- The noise floor (the original against its own second run) is 0; if it is not, the cause is fixed in the setup (seed, clock,
  order), never in a threshold.
- The port: `express` at `^5.3.0` in `package.json` and its `yarn.lock` resolved by yarn; every other dependency at the
  original's locked version (no new dependency); changes only where Express 5 needs them, each commented. No `catchAsync`
  removal or other clean-up that Express 5 would allow: that is not the pair.
- Planted defects, written now (below): each goes into a fresh copy of the finished port, one at a time, with
  `scripts/api-proof/mutants.mjs` on the hosted workflow ("API seeded defects"); each recorded as caught or missed with the
  reason; the unchanged control must have no finding. A miss is reported as a miss.
- The proof that counts is the hosted run on `main`. The application passes with every item; otherwise it is recorded as failed.

Planted defects, fixed before the port (each a realistic Express 5 upgrade mistake; ids are the rule areas of the pack):

| Id | Defect | Express 5 change | Requests expected to show it |
|---|---|---|---|
| query-getter-not-copied | the port does not give `req.query` a writable copy per request | `req.query` getter | every request (xss-clean throws first), list/* and mail/reset-*, mail/verify-* among them |
| query-parser-simple | the port does not set `query parser` back to `extended` | query parser default | list/operator-in-query, list/bracket-array, list/nested-object |
| body-not-defaulted | the port does not restore `req.body = {}` when nothing was parsed | body-parser 2 | auth/login-no-body, register/no-body, register/text-plain-body, tokens/logout-no-body, write/admin-creates-no-body, write/ben-patch-no-body, and the body probes |
| urlencoded-extended-dropped | `express.urlencoded({ extended: true })` becomes `express.urlencoded()` | urlencoded default | auth/login-form-nested-email |
| options-wildcard-misses-root | the `*` OPTIONS route becomes `'/*splat'` instead of `'/{*splat}'` (`/` no longer matches) | path-to-regexp 8 | none expected: `app.use(cors())` answers every OPTIONS before the route, so the route is never reached; a miss is predicted |
| send-status-signature | `res.status(201).send(user)` in `createUser` written the Express 4 way, `res.send(httpStatus.CREATED, user)` | `res.send(status, body)` removed | write/admin-creates (200 with body `201`) |
| req-param-kept | `getUser` reads `req.param('userId')` instead of `req.params.userId` | `req.param()` removed | user/admin-gets-ben, user/ben-gets-self, user/unknown-id, user/fay-stored-name (500) |
| catch-async-dropped | `getUser` loses its `catchAsync` wrapper | rejected promises reach the error handler | none expected: Express 5 passes the rejection to the same error handler, so the answers are the same; a miss is predicted |

Not planted, because the result is not a difference the runner can score: a `*` or `:id?` route string and `app.del` make the
process exit at start (the runner records "the patched port does not start", an error, not a catch). The bare-bump scout is the
evidence for that breaker. `res.redirect('back')` has no place in an application without redirects.

Rules for the port: written from this pack's files, the application's source and the Express 5 migration guide
(https://expressjs.com/en/guide/migrating-5.html) and changelog; each rule names its page. The whole port is written before
anything is compared; the numbers of the first complete hosted run are kept as they are. Every place where the pack was wrong or
silent is logged in `PORT-LOG.md`. No change to a comparator, a normaliser, the corpus, the seed or this list after the port
starts, except as a dated amendment below.

## Not compared

- What is stored in MongoDB directly (there is no MongoDB database adapter): token documents, password hashes and the
  `createdAt`/`updatedAt` fields the API hides. State is compared only as the API reads it back (list and read requests after
  writes, sign-in with a changed password).
- The production branches of the application: the rate limiter on `/v1/auth` and the generic "Internal Server Error" text
  (`NODE_ENV=production`), the Swagger UI (`NODE_ENV=development`), pm2.
- Password reset and e-mail verification with a valid token: the token only reaches the user in the e-mail body, which the
  corpus cannot read back into a request.
- Timing, logs (morgan, winston), concurrency, the original's Jest tests, other Node versions than 22, MongoDB versions.
- Express 5 changes this application does not reach (table above): covered by the planted defects or by the documentation only.

## Amendments

<!-- Empty until the port starts. Each change after that: date, what changed, why. Never change a criterion to fit a result. -->
- 23 December 2026, after the port was written and its first hosted run dispatched (its result not yet read), the two scouts
  were read. Bare bump [51345692343](https://github.com/farisbasha/rewrite-anything/actions/runs/51345692343): as predicted, the
  Express 5 side never starts (`PathError [TypeError]: Missing parameter name at index 1: *` from `app.options('*', cors())`);
  yarn's resolved `yarn.lock` from that build is the one the port uses. A/A
  [51345629515](https://github.com/farisbasha/rewrite-anything/actions/runs/51345629515) (the original in the port's place):
  329 of 359 items pass, 0 findings, noise floor 0 of 343 requests, 30 items not judged (cascade) because the corpus was
  wrong, not the application: the original's Joi `email()` rejects the `.test` top-level domain, so `register/10-dora`,
  `register/18-html-in-name`, `write/64-admin-creates` and `mail/27-forgot-ben` answered 400 `"email" must be a valid email` on
  both sides and their captures never existed. **Change:** every address of the corpus and the seed moves from `example.test`
  to `example.com` (the account names above read `admin@example.com`, `ben@example.com`, `cleo@example.com`); no request,
  criterion or planted defect is added, removed or changed otherwise.
- 23 December 2026, rig: the original's mailer logs in (`auth` from `SMTP_USERNAME`/`SMTP_PASSWORD`); without them
  `mail/send-verification-ben` answered 500 `Missing credentials for "PLAIN"` on both sides and no mail reached the sink. The
  rig now passes a fixed user name and password; the run's SMTP sink accepts any login. No request or criterion changes.
- 23 December 2026, after the port's first hosted run [51346741137](https://github.com/farisbasha/rewrite-anything/actions/runs/51346741137)
  (read; its numbers are kept in `PORT-LOG.md`). The port's OPTIONS route is now the RegExp `/^(\/.*)$/` instead of
  `'/{*splat}'` (PORT-LOG entry 4). The planted defect `options-wildcard-misses-root` therefore replaces that RegExp with
  `'/*splat'`; its idea (the wildcard written in the form that does not match `/`) is unchanged. Its prediction changes from
  missed to **caught**, written before any seeded-defects run: run 51346741137 showed that the route's form decides the text of
  the 400 for a bad percent escape, and `'/*splat'` decodes segment by segment like `'/{*splat}'`, so `http/94-bad-percent`
  and its probes should differ.
- 23 December 2026, same run: the 10 `body-null` probes differ in the 400's text (body-parser 2 quotes the body where
  body-parser 1 printed `#`). The port reproduces body-parser 1's text (rule `request.08`, PORT-LOG entry 5); no criterion
  changes.
- 23 December 2026, after the first seeded-defects run [51351053180](https://github.com/farisbasha/rewrite-anything/actions/runs/51351053180)
  (it wrote no table: one row was an error). (1) `query-getter-not-copied` was reported as "the patched port does not start":
  the rig called a side ready only when `/v1/users` answered 401, and this defect turns every request into a 500, as predicted
  above. The rig now calls a side ready when it answers HTTP at all (the first version of that change, run
  [51354112190](https://github.com/farisbasha/rewrite-anything/actions/runs/51354112190), stopped the rig under `set -e` while the
  side was still starting; fixed). (2) `rig/mutants.json` still carried the first prediction
  (missed) for `options-wildcard-misses-root`; the prediction registered above before that run is caught, and the table now says
  so. The run's own rows: 6 caught (that one among them), `catch-async-dropped` missed as predicted, the control clean. No
  defect, request or criterion changes.
- 23 December 2026, counting: the request-group table above lists `write` as 18; the corpus has 19 `write` requests, and the
  total of 94 stated above is right.
- 23 December 2026, after the ledger run from `main` (51362231670, pass): the port's `yarn.lock` takes the in-range fixes of
  seven Dependabot alerts (qs, semver, cross-spawn, http-cache-semantics, ws, joi, systeminformation; lockfile only, each inside
  its range and major). The original keeps its own lock; mongoose 5 to 6 is left out (a major changes the application under
  test). This departs from the pass criterion "every other dependency at the original's locked version" for these seven
  packages; the branch proof [51365060297](https://github.com/farisbasha/rewrite-anything/actions/runs/51365060297) passed 359 of
  359 with them, noise 0, and the next ledger run from `main` is the one that counts.
