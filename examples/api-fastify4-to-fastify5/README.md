# Example: wealth-tracker, Fastify 4 to Fastify 5

The same server upgraded in place from Fastify 4.29.1 to Fastify 5, with its five `@fastify` plugins, checked with
`rwa prove api`. Pack: [packs/fastify4-to-fastify5](../../packs/fastify4-to-fastify5).

The original is [nicejade/wealth-tracker](https://github.com/nicejade/wealth-tracker) at
`a362316dd23014db1a24672916b060a18ac40922`, folder `server/` (MIT, JadeYang): assets and their history, goals, notes with a
calendar, custom currencies, backup export and import, an access password with a session cookie, on Sequelize and SQLite,
with helmet, cookies, rate limiting, multipart, static files and an XML body parser.

The port is in [port/](port/), every changed line in [port/MAPPING.md](port/MAPPING.md). Its hosted branch run, with
the final corpus (PREREG amendments 11 and 12): MATCH, 505 of 505 items pass, no finding, noise 0
([run 51736615306](https://github.com/farisbasha/rewrite-anything/actions/runs/51736615306)); report and board in
[results/](results/). A/A, the original in the port's place: 505 of 505, noise 0
([run 51736611191](https://github.com/farisbasha/rewrite-anything/actions/runs/51736611191)). Planted defects: 6 caught,
1 expected miss, 1 not run, of 8 pre-registered; 5 of 8 against the predictions made before the scouts
([DEFECTS.md](../../packs/fastify4-to-fastify5/proof/DEFECTS.md)). The pre-registration
([PREREG.md](../../packs/fastify4-to-fastify5/proof/PREREG.md)) came first; these are branch runs, and the pack's status
comes from the hosted run on `main`.
Order breach, disclosed: the three scout runs (an A/A run and two version bumps) were read before the port was written, so
their differences were known when the rules were finished; PREREG amendment 2 records it and PORT-LOG marks each rule learned
from a scout.

## What is compared

[fastify4-vs-fastify5.api.json](fastify4-vs-fastify5.api.json): 117 requests in twelve groups (password, assets,
records, insights, goals, currencies, settings, backup, advice, access, http, reset). The first request sets the access
password and captures the session cookie; every later request carries it in its own `Cookie` header. It is on each
request rather than in the config's global `headers` as a workaround for #1172: the access matrix removes a request's
own credentials, but global headers were added back, so its anonymous requests were not anonymous (PREREG amendment 5).
Up to 8 generated probes per endpoint, of every default kind but `auth-wrong-scheme` (#1189, PREREG amendment 8), the
access matrix of the GET routes (anonymous), and eight tables read from each side's SQLite file after the run. No
waiver, mask, ignore or extra normaliser. The nine timestamp values of the backup export were masked until #1162 taught
the timestamp normaliser Sequelize's SQLite shape (PREREG amendments 2 and 7); they are compared again.

Each side runs in its own container with the database on tmpfs, so a reset is a fresh container. `rig/public/` stands in for
the client build, which is not in the repository; both sides serve the same files from it.

## Reproduce it

Needs Docker, Node 20 or newer, git, curl and bash (see [docs/api-proofs.md](../../docs/api-proofs.md)).

```bash
npm ci && npm run build
scripts/api-proof/run.sh examples/api-fastify4-to-fastify5 out     # report, findings, board, logs in ./out
```
