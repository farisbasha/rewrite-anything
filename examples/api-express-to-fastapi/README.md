# Example: RealWorld (Conduit), Express 5 to FastAPI

A FastAPI port of an Express backend, compared with the original by `rwa prove api`. Pack:
[packs/express-to-fastapi](../../packs/express-to-fastapi).

The ledger run from `main` on a GitHub ubuntu runner (Docker): run
[50669158972](https://github.com/farisbasha/rewrite-anything/actions/runs/50669158972), entry
`express-to-fastapi/2026-12-20-50669158972`, attested. The branch run before the merge
([50665908226](https://github.com/farisbasha/rewrite-anything/actions/runs/50665908226)) gave the same numbers. Report:
[results/proof-report.v0.json](results/proof-report.v0.json), board: [results/report.html](results/report.html), agent
file: `results/findings.json`.

| old | new | items passing | findings (high / medium / low) | noise floor |
|---|---|---|---|---|
| Express 5.2 + Sequelize 6 + Postgres 17 | FastAPI 0.168 + SQLAlchemy 2.1 + psycopg 3.3 on Python 3.12, Postgres 17 | 675 of 675 (verdict `pass`) | 0 / 0 / 0 | 0 of 650 requests differ between two runs of the original |

The original is the `backend/` of [TonyMckes/conduit-realworld-example-app](https://github.com/TonyMckes/conduit-realworld-example-app)
(MIT) at the commit in `pins.env`, the original of the other express-to-* proofs. The plan was committed before the port:
[PREREG.md](../../packs/express-to-fastapi/proof/PREREG.md). What happened on the way:
[PORT-LOG.md](../../packs/express-to-fastapi/proof/PORT-LOG.md).

## What is compared

- The requests of four sources, none written for this pair: the RealWorld conformance collection (Bruno), and through
  [config-requests](../adapters/config-requests) the hand-written requests of the express-to-fastify (`flow/`),
  express-to-go (`edge/`, `cors/`) and express-to-axum (`quirks/`) proofs, plus the generated probes.
- Status, media type and its parameters, the headers of the judge's default families and the config's list
  (`www-authenticate`, `allow`, `location`, `vary`, `access-control-*`), the JSON body.
- Six logical tables through one SQL per table on both sides, and an access matrix by three roles.

The one waiver, `corpus-cascade-both-sides`, is the one every express-to-* proof carries: the original fails earlier in
the collection, so some requests use a variable neither side could capture. It never excuses a difference between the sides.

## How the port was made

- Kept: the original's controllers, one FastAPI router per controller file, in the same statement order.
- In front of FastAPI: one ASGI layer (`port/app/express.py`) does what Express does around a handler: `cors()`,
  `express.json()`, the route table with Express's matching, HEAD, ETag, the two 404s. FastAPI sees only requests a
  route takes (rules `routing.*`).
- No Pydantic request models: the handlers read JavaScript values (`port/app/js.py`, `v8json.py`), because the
  original answers a number where a string is expected with Sequelize's or Postgres's text, not a 422 (`errors.02`).
  Pydantic is in the image as FastAPI's dependency only.
- SQLAlchemy 2: declarative models create the schema `sequelize.sync()` creates; Core for writes; the statements whose
  text shows in an answer (request values as literals, `LIMIT NaN`, lists without `ORDER BY`) are sent as Sequelize
  writes them (`data.*`).

## Planted defects

Hosted run [50663625555](https://github.com/farisbasha/rewrite-anything/actions/runs/50663625555): a clean baseline,
then 20 planted defects one at a time; **19 of 20 caught**, each as the table expects. The miss was predicted before
the port: no request sends a password longer than 72 bytes; `tests/test_libs.py` covers it. Table:
[DEFECTS.md](../../packs/express-to-fastapi/proof/DEFECTS.md).

## Reproduce it

Needs Docker, Node 20 or newer, git, curl and bash (see [docs/api-proofs.md](../../docs/api-proofs.md)).

```bash
npm ci && npm run build
scripts/api-proof/run.sh examples/api-express-to-fastapi out     # report, findings, board, logs in ./out
node scripts/api-proof/mutants.mjs examples/api-express-to-fastapi --rwa-args "--no-probes --noise-runs 0"
cd examples/api-express-to-fastapi/port && pip install -r requirements.txt pytest && python -m pytest tests
```

Containers, network and images are named `rwa-ef2-*`; the host ports are 18331 (original) and 18332 (port).

## Limits and licences

See "Not covered" in [the pack's proof notes](../../packs/express-to-fastapi/proof/README.md). Nothing here says
FastAPI is better or worse than Express. The port is MIT; the original's notice is `port/LICENSE-original`.
