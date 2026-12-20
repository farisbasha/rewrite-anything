# Port log: express-to-fastapi

Written while you port, not after. Each time the original surprised you, the pack was silent or wrong, or a proof run
found a difference, add one entry. Then turn the entries that will happen again into rules (card
`harness/contrib/pack/3-port.md`). `rwa pack done express-to-fastapi` checks this file.

## What I read

- The original at 5e127d8: `backend/index.js`, `routes/*`, `controllers/*`, `middleware/*`, `helper/*`, `models/*`,
  `config/config.js`.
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

## Turned into rules

<!-- The rule ids (as in mappings/ or checklists/) that these entries became, one per line: `routing.03: from entry 2`. -->

- original.01: from entry 1
- original.05: from entry 1
- original.06: from entry 2
- original.08: from entry 3

## Not turned into rules

- None yet.
