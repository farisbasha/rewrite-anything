# Port log: express4-to-express5

Written while preparing the pre-registration and during the port. The first entries came before any port file.

## What I read

- This repository: AGENTS.md, the pack cards in harness/contrib/pack/ and pack-api.md, packs/wanted.yaml (express4-to-express5),
  examples/upgrade-express, the proof folders of packs/express-to-fastify and the API pairs' rigs (examples/api-django-to-axum),
  scripts/api-proof/ (run.sh, check.mjs, mutants.mjs), the SMTP sink (src/modes/api/sinks/smtp.ts), the express detector
  (src/core/detect/detectors/express.ts) and the feature aliases of src/core/detect/plan.ts.
- The original at 179ae84e: package.json and yarn.lock, src/index.js, src/app.js, src/config/ (config, passport, morgan, tokens,
  roles), src/middlewares/ (auth, validate, error, rateLimiter), src/routes/v1/, src/controllers/, src/services/,
  src/validations/ (custom.validation.js too), src/models/ (with the toJSON and paginate plugins), src/utils/ (catchAsync, pick,
  ApiError).
- The two sanitizers in the original's lock: xss-clean 0.1.1 (`lib/index.js`) and express-mongo-sanitize 2.1.0 (`index.js`).
- Upstream: the Express "Migrating to Express 5" guide (expressjs.com, source `src/content/pages/en/guide/migrating-5.mdx`),
  body-parser 1.19.0 and 2.4.0 `lib/types/json.js`.

## Log

1. Choosing the application: Express 4 APIs that are popular, permissive and still on Express 4 at a commit with a lock file.
   node-express-boilerplate (MIT) uses `app.options('*')`, `xss-clean`, `express-mongo-sanitize`, a Joi `validate()` that
   writes `req.query`, `express.urlencoded({ extended: true })`, and `catchAsync`: five of the Express 5 changes in one app.
   PREREG lists the rejected candidates.
2. Before the port, on express 5.3.0 in a scratch install: `req.query` is a getter without a setter, so the two sanitizers,
   both `'use strict'`, throw a `TypeError` on every request when they assign it; `validate()` does `Object.assign(req, value)`
   and throws too. Written down as `request.01` and `deps.02`.
3. Bare-bump scout (run 51345692343): the Express 5 side never starts, `PathError [TypeError]: Missing parameter name at index 1:
   *`, from `app.options('*', cors())`. As pre-registered. Rule `routing.01`.
4. Port, first hosted run 51346741137: 309 of 359 items pass, 20 low findings, noise 0, 30 cascades (entry 6). Ten findings were
   `http/94-bad-percent` and its probes: Express 4 answered 400 `Failed to decode param '/v1/users/%E0%A4%A'`, the port
   `... '%E0%A4%A'`. The OPTIONS route decodes every request's path, even though `app.use(cors())` answers OPTIONS first; `'*'`
   in Express 4 is one capture of the whole path, `'/{*splat}'` decodes segment by segment. Checked on 5.3.0: the RegExp
   `/^(\/.*)$/` keeps one capture and names the whole path. The port now uses it. Rule `routing.01` (its third option).
5. Same run: the other ten findings were the `body-null` probes. body-parser 1.19.0 on Node 22 answers a JSON body `null` with
   `Unexpected token 'n', "#" is not valid JSON` (its `#` placeholder leaks into the message); body-parser 2.4.0 quotes the body.
   Rebuilding body-parser 1's text from `err.body` before the error converter gives the same text for 11 bodies checked
   (primitives, leading blanks, long bodies). The port does it. Rule `request.08`.
6. The A/A scout (run 51345629515, the original in the port's place) passed 329 of 359 with 0 findings; the 30 not judged were
   cascades. The corpus used `@example.test` addresses and the original's Joi `email()` rejects the `.test` domain: registers and
   `forgot-password` answered 400 on both sides and their captures never existed. Corpus and seed moved to `example.com`
   (PREREG amendment). Not a rule: it is the corpus, not the upgrade.
7. The same scout showed no mail in the sink: `send-verification` answered 500 `Missing credentials for "PLAIN"` on both sides,
   because the mailer always logs in. The rig passes a user name and password; the sink accepts any login (PREREG amendment).
8. The lock: yarn 1.22.22 resolved `express@^5.3.0` in the bump scout's build; the lock was taken from that build's log. Against
   the original's lock only Express's own tree moved (body-parser 2.4.0, router 2.3.0, path-to-regexp 8.4.2, qs 6.17.2, send
   1.2.1, serve-static 2). Rule `deps.01`.
9. Port: `validate()` copies `params`, `query` and `body` from `req` with `pick()`, which takes only **own** properties
   (`hasOwnProperty`). Under Express 5, `req.query` is a getter on the prototype, so without `request.01` the query would not be
   validated at all; and body-parser 2 leaves `req.body` unset when it parsed nothing, so the body schema would see no body where
   Express 4 gave it `{}` and listed each missing field. The port gives `req.query` an own writable copy and sets `req.body = {}`
   after the parsers. Rules `request.01`, `request.03`; planted defects `query-getter-not-copied` and `body-not-defaulted` test
   them.
10. Port: `query parser` set back to `extended` (`role[$ne]=user` and `role[]=admin` in the corpus are objects and arrays only with
   qs), and `express.urlencoded({ extended: true })` was already explicit in the original, so `request.04` needed no change here.
   Rules `request.02`, `request.04`.

## Turned into rules

- `routing.01`: from entries 3 and 4
- `request.01`: from entry 2
- `request.02`: from entry 10
- `request.03`: from entry 9 (and `request.01` again)
- `request.08`: from entry 5
- `deps.01`: from entry 8
- `deps.02`: from entry 2

## Not turned into rules

- Entries 6 and 7 are about the corpus and the rig of this application (an address domain its validator rejects, a mailer that
  always logs in); they are in the PREREG amendments.
- `catchAsync` stays in the port (pass criteria); `errors.01` comes from the migration guide and the planted defect
  `catch-async-dropped`, not from a finding.
