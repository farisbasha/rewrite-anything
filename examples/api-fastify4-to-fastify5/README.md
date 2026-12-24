# Example: wealth-tracker, Fastify 4 to Fastify 5

The same server upgraded in place from Fastify 4.29.1 to Fastify 5, with its five `@fastify` plugins, checked with
`rwa prove api`. Pack: [packs/fastify4-to-fastify5](../../packs/fastify4-to-fastify5).

The original is [nicejade/wealth-tracker](https://github.com/nicejade/wealth-tracker) at
`a362316dd23014db1a24672916b060a18ac40922`, folder `server/` (MIT, JadeYang): assets and their history, goals, notes with a
calendar, custom currencies, backup export and import, an access password with a session cookie, on Sequelize and SQLite,
with helmet, cookies, rate limiting, multipart, static files and an XML body parser.

No run of the port yet: the pre-registration ([PREREG.md](../../packs/fastify4-to-fastify5/proof/PREREG.md)) comes first.
Order breach, disclosed: the three scout runs (an A/A run and two version bumps) were read before the port was written, so
their differences were known when the rules were finished; PREREG amendment 2 records it and PORT-LOG marks each rule learned
from a scout.

## What is compared

[fastify4-vs-fastify5.api.json](fastify4-vs-fastify5.api.json): 115 requests in twelve groups (password, assets, records,
insights, goals, currencies, settings, backup, advice, access, http, reset). The first request sets the access password and
captures the session cookie; every later request carries it in its own `Cookie` header. It is on each request rather than in
the config's global `headers` as a workaround for #1172: the access matrix removes a request's own credentials, but global
headers were added back, so its anonymous requests were not anonymous (PREREG amendment 4). Up to 6 generated probes per
endpoint, the access matrix of the GET routes (anonymous), and eight tables read from each side's SQLite file after the run.
No waiver, ignore or extra normaliser; one temporary `mask`, for the nine timestamp values of the backup export (Sequelize's
SQLite shape, which the timestamp normaliser does not read; PREREG amendment 2). The proof that counts runs on `main` only
after #1162 (the normaliser reads that shape) merges and the mask is removed.

Each side runs in its own container with the database on tmpfs, so a reset is a fresh container. `rig/public/` stands in for
the client build, which is not in the repository; both sides serve the same files from it.

## Reproduce it

Needs Docker, Node 20 or newer, git, curl and bash (see [docs/api-proofs.md](../../docs/api-proofs.md)).

```bash
npm ci && npm run build
scripts/api-proof/run.sh examples/api-fastify4-to-fastify5 out     # report, findings, board, logs in ./out
```
