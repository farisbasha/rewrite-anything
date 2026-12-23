# Example: node-express-boilerplate, Express 4 to Express 5

The same application upgraded in place from Express 4.17.1 to Express 5.3.0, checked with `rwa prove api`. Pack:
[packs/express4-to-express5](../../packs/express4-to-express5).

The original is [hagopj13/node-express-boilerplate](https://github.com/hagopj13/node-express-boilerplate) at
`179ae84efec61b14206d0305d941daed6c6d07f9` (MIT, Hagop Jamkojian): users and auth over MongoDB with Mongoose, JWT through
Passport, Joi validation, helmet, xss-clean, express-mongo-sanitize, compression, cors and nodemailer.

Hosted run [51354823539](https://github.com/farisbasha/rewrite-anything/actions/runs/51354823539) on branch `express5-port`
(port tree `5b2a5fce`, the same tree as run 51351046897, which also passed 359 of 359 before the rig's readiness check changed),
GitHub-hosted ubuntu, node 22.24.0, express 5.3.0, MongoDB 5.0.31. A run on a branch never writes the
ledger.

| old | new | items passing | findings (high / medium / low) | noise floor |
|---|---|---|---|---|
| Express 4.17.1, node 22, MongoDB 5.0.31 | Express 5.3.0, same code otherwise | 359 of 359 | 0 / 0 / 0 | 0 of 343 |

## What is compared

[express4-vs-express5.api.json](express4-vs-express5.api.json): 94 requests in eight groups (auth, register, tokens, mail, list,
user, write, http), logged in as an admin and a user, with up to 8 generated probes per request (249 in the run) and the access
matrix of the GET routes (16 items). Each side has its own MongoDB, seeded with the same three users
([rig/seed.js](rig/seed.js)); mail goes to the run's SMTP sink (2 messages per side). No mask, normaliser, ignore or waiver.

## How the port was made

[port/](port/) is the original with `express` at `^5.3.0` in `package.json`, `yarn.lock` resolved by yarn 1.22.22 (only
Express's own tree moved) and five changes in `src/app.js`, each with a comment:

1. `app.set('query parser', 'extended')`: Express 5's default is `simple`.
2. `req.body = {}` after the parsers when nothing was parsed: body-parser 2 leaves it `undefined`.
3. An own, writable `req.query` per request: xss-clean, express-mongo-sanitize and `validate()` assign it, and `pick()` only sees
   own properties.
4. The `'*'` OPTIONS route as the RegExp `/^(\/.*)$/`: `'*'` throws at start, and `'/{*splat}'` changes the 400 text for a bad
   percent escape (first run).
5. body-parser 1's error text for a JSON body that is not an object or array (first run).

The first hosted run, 51346741137, had 309 of 359 passing with 20 low findings (the texts of 4 and 5) and 30 items not judged
because of a corpus error that the A/A scout found (addresses at `.test`, which the original rejects). How each was found and
fixed: [PORT-LOG.md](../../packs/express4-to-express5/proof/PORT-LOG.md).

## Reproduce it

Needs Docker, Node 20 or newer, git, curl and bash (see [docs/api-proofs.md](../../docs/api-proofs.md)).

```bash
npm ci && npm run build
scripts/api-proof/run.sh examples/api-express4-to-express5 out     # report, findings, board, logs in ./out
```
