# Example: node-express-boilerplate, Express 4 to Express 5

The same application upgraded in place from Express 4.17.1 to Express 5.3.0, checked with `rwa prove api`. Pack:
[packs/express4-to-express5](../../packs/express4-to-express5).

The original is [hagopj13/node-express-boilerplate](https://github.com/hagopj13/node-express-boilerplate) at
`179ae84efec61b14206d0305d941daed6c6d07f9` (MIT, Hagop Jamkojian): users and auth over MongoDB with Mongoose, JWT through
Passport, Joi validation, helmet, xss-clean, express-mongo-sanitize, compression, cors and nodemailer.

Status: no port yet. This folder holds the rig, the seed and the corpus, registered in
[PREREG.md](../../packs/express4-to-express5/proof/PREREG.md) before the port.

## What is compared

[express4-vs-express5.api.json](express4-vs-express5.api.json): 94 requests in eight groups (auth, register, tokens, mail, list,
user, write, http), logged in as an admin and a user, with up to 8 generated probes per request and the access matrix of the GET
routes. Each side has its own MongoDB, seeded with the same three users ([rig/seed.js](rig/seed.js)); mail goes to the run's
SMTP sink. No mask, normaliser, ignore or waiver.

## Reproduce it

Needs Docker, Node 20 or newer, git, curl and bash (see [docs/api-proofs.md](../../docs/api-proofs.md)).

```bash
npm ci && npm run build
scripts/api-proof/run.sh examples/api-express4-to-express5 out     # report, findings, board, logs in ./out
```
