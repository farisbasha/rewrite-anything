# Port log: express-to-fastapi

Written while you port, not after. Each time the original surprised you, the pack was silent or wrong, or a proof run
found a difference, add one entry. Then turn the entries that will happen again into rules (card
`harness/contrib/pack/3-port.md`). `rwa pack done express-to-fastapi` checks this file.

## What I read

- The original at 5e127d8: `backend/index.js`, `routes/*`, `controllers/*`, `middleware/*`, `helper/*`, `models/*`,
  `config/config.js`.
- Node's and the original's own answers, printed into tables the port's unit tests read: `port/tests/make_v8_cases.mjs`
  (JSON.parse and the original's 500 bodies for 55 bodies), `make_lib_cases.mjs` (its jsonwebtoken and bcrypt),
  `make_js_cases.mjs` (String, Number, parseInt, trim, slugify, querystring, encodeurl, content-type).
- In this repository: `packs/express-to-go` and `packs/express-to-axum` (the same original), `packs/flask-to-fastapi`
  and `packs/django-to-fastapi` (FastAPI rules), `docs/api-proofs.md`, `docs/trust/comparator-api-headers.md`, the
  `harness/contrib/pack*` cards.

## Log

<!-- At least three entries. One line each is enough: what happened, the evidence (a file, a finding, a run), what you did. -->

- 1. Before the port: the original's setup in `index.js` (cors, express.json, routers, the GET-only catch-all, the
  error handler) does five things FastAPI does differently by default. Written as `original.01` to `original.05`.
- 2. Before the port: the controllers read request values with no validation (`controllers/users.js`), so typed
  request models would answer where the original answers. `original.06`.
- 3. Before the port: the schema comes from `sequelize.sync()`, which creates the join tables the migrations folder
  does not have (`models/*.js`). `original.08`.

- 4. V8's JSON.parse, checked against Node 22.24 and the running original (`tests/test_v8json.py`, 55 inputs): a
  parser written after the express-to-go port's rules got two of them wrong. `[1` at the end is "Expected ',' or ']'
  after array element in JSON at position 2", not "Unexpected end of JSON input"; `{"a":01}` is "Unexpected number" at
  the second digit. V8 names a character outside the BMP by its first UTF-16 unit only. Fixed; all 110 cases pass. `js.02`.
- 5. jsonwebtoken, checked against the original's own module (`tests/test_libs.py`, 25 tokens): a header with
  `typ: JWT` and a payload that is not JSON answers V8's `JSON.parse` text ("Unexpected token 'o', \"not json\" is not
  valid JSON"), not "invalid token". `auth.02`.
- 6. Express decodes route parameters when a path matches, before the method, and `app.get("/*any")` decodes its
  splat segment by segment for every method: `curl -X POST /foo/%E0%A4%A` on the original answers 500 "Failed to decode
  param '%E0%A4%A'", like `DELETE /api/profiles/%E0%A4%A`. The layer collects the first decode error of every route
  whose path matches, then the catch-all's. `routing.02`, `routing.03`.
- 7. FastAPI 0.168 includes routers lazily: `app.routes` holds `_IncludedRouter` objects, so a check that the Express
  route table and the FastAPI routes agree read nothing and failed at start. It reads the routers' own routes now
  (`app/main.py`). One-off: a start-up check, not behaviour.
- 8. `exec_driver_sql` with psycopg 3 parses `%` placeholders even with no parameters: `select 'a%b%%c'` came back as
  `a$1%c`. Every `%` of a statement built from request values is doubled. `data.06`.
- 9. An `@app.exception_handler(Exception)` answers from Starlette's outermost `ServerErrorMiddleware`, outside the
  layer that adds `Access-Control-Allow-Origin` and the ETag. Errors are turned into the original's answers in a
  route class instead (`ExpressRoute`), so they pass back through the layer. `errors.01`.
- 10. First local run (20 Dec, Mac, both sides native: Node 22.24 with the original's lockfile, Python 3.14 venv with
  the pinned requirements, Postgres 17 on a private socket): fast loop 303 of 303, then the full run with probes and
  the noise floor 675 of 675, noise 0 of 650. The ETag of `GET /api/tags` is the original's byte for byte.
- 11. Local preflight of the 20 planted defects on that rig: a clean baseline, 19 caught, `bcrypt-long-password-error`
  missed as predicted, and `json-charset-dropped` caught although PREREG predicted a miss (257 low findings on
  `content-type` parameters): the prediction misread the judge, which keeps the charset. PREREG amendment 1. The two
  defects whose prediction named the `method-unsupported` probes were caught without probes by `edge/43`
  (`PATCH /api/tags`) and `edge/13` (`POST /api/users/no-such-route`).
- 12. Hosted planted defects, run 50663625555 (GitHub ubuntu runner, Docker, the image built from `rig/Dockerfile.new`
  on Python 3.12): the same 20 results, exit 0 (every result as the table expects). `DEFECTS.md`.
- 13. Schema check: `pg_dump -s` of the original's database and of the port's after the local run differ only in the
  random `\restrict` token pg_dump 17 writes. `data.01`.
- 14. Hosted proof, run 50665908226 (GitHub ubuntu runner, Docker, the image from `rig/Dockerfile.new`, Python
  3.12.16): 675 of 675, noise 0 of 650, the same numbers as the local run of entry 10. Its report is the one committed.

## Turned into rules

<!-- The rule ids (as in mappings/ or checklists/) that these entries became, one per line: `routing.03: from entry 2`. -->

- original.01: from entry 1
- original.05: from entry 1
- original.06: from entry 2
- original.08: from entry 3
- js.02: from entry 4
- auth.02: from entry 5
- routing.02: from entry 6
- routing.03: from entry 6
- data.06: from entry 8
- errors.01: from entry 9
- data.01: from entries 3 and 13

## Not turned into rules

- Entry 7: a start-up self-check of this port, not a behaviour of either side.
- Entries 10 to 12 and 14: results, not behaviour.
