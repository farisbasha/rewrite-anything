# Port log: express4-to-express5

Written while preparing the pre-registration and, later, during the port. The first entries came before any port file.

## What I read

- This repository: AGENTS.md, the pack cards in harness/contrib/pack/ and pack-api.md, packs/wanted.yaml (express4-to-express5),
  examples/upgrade-express, the proof folders of packs/express-to-fastify and the API pairs' rigs, scripts/api-proof/ and the SMTP
  sink (src/modes/api/sinks/smtp.ts).
- The original at 179ae84e: package.json and yarn.lock, src/app.js, src/config/, src/middlewares/, src/routes/v1/,
  src/controllers/, src/services/, src/validations/, src/models/, src/utils/.
- xss-clean 0.1.1 and express-mongo-sanitize 2.1.0; the Express "Migrating to Express 5" guide.

## Log

1. Choosing the application: node-express-boilerplate (MIT) uses `app.options('*')`, `xss-clean`, `express-mongo-sanitize`, a
   Joi `validate()` that writes `req.query`, `express.urlencoded({ extended: true })` and `catchAsync`. PREREG lists the
   rejected candidates.
2. On express 5.3.0 in a scratch install: `req.query` is a getter without a setter, so the two sanitizers, both `'use strict'`,
   throw on every request when they assign it. Written down as `request.01` and `deps.02`.
3. Bare-bump scout (run 51345692343): the Express 5 side never starts, `Missing parameter name at index 1: *`, from
   `app.options('*', cors())`. As pre-registered. Rule `routing.01`.
4. A/A scout (run 51345629515): 329 of 359, 0 findings, 30 cascades from `.test` addresses the original rejects, and no mail
   because the mailer logs in. Corpus, seed and rig fixed (PREREG amendments).

## Turned into rules

- `routing.01`: from entry 3
- `request.01`: from entry 2
- `deps.02`: from entry 2

## Not turned into rules

- Entry 4 is about the corpus and rig of this application; it is in the PREREG amendments.
