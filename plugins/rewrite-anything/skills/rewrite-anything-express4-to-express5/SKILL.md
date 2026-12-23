---
name: rewrite-anything-express4-to-express5
description: Upgrade an Express 4 backend to Express 5 in place and check every response against the Express 4 original with `rwa prove api`. Use when asked to upgrade, migrate or port an Express 4 service to Express 5, or when an `express@5` bump breaks routes, query parsing or request bodies.
---

# Express 4 to Express 5

You upgrade a running Express 4 service to Express 5 in place. The Express 4 build keeps running as the reference; `rwa prove api`
replays one request corpus against both and compares status, headers and body of every answer, the access matrix and outgoing
mail. The upgrade is done when the Express 5 service starts, and the same requests return the same responses from both.

Status: experimental until a proof run from `main` is in the ledger (see `proof/README.md`). The proof was measured on one
application (node-express-boilerplate: 13 endpoints, MongoDB, JWT, Joi, xss-clean, express-mongo-sanitize). It does not cover
templates and views, static files, cookies and sessions, uploads, websockets or performance.

## Guardrails

- Do not change the Express 4 original. It is the reference.
- Change `express` only, and let the package manager update the lock; keep every other locked version (`deps.01`).
- Change only what Express 5 needs, with a comment naming the change. No clean-up in the same step (`per-unit.06`).
- The upgrade is done only when the same requests return the same responses from both builds.
- Keep a `MAPPING.md` next to the service: every changed line and the rule id it follows.

## How to work

The rewrite-anything kernel (K1 to K10) applies: the proof decides, a person decides waivers.

1. **Inventory.** Run the greps of `pre-port.04` to `pre-port.07`: route strings, writers of `req.query`, readers of `req.body`,
   removed signatures. Each hit names its rule.
2. **Run the original once** from its lock file, with its own database and seed, and call it with the corpus. Read the answers
   before you change a line.
3. **Bump Express** (`yarn add express@^5` or `npm install express@^5`) and start the service. If it exits at start, the stack
   names the route string: `routing.01` to `routing.03`, `routing.05`.
4. **Global behaviour first**, in `app.js`, before any route: `request.01` (a writable `req.query` before the first middleware
   that writes it), `request.02` (the `extended` query parser), `request.03` (`req.body = {}` after the parsers), `request.04`, and `request.08` if error texts reach clients.
5. **Then the handlers**: `response.*`, `request.05` to `request.07`, `errors.*`.
6. **Compare.** `npx rewrite-anything prove api --config <config>`, with requests that reach each rule: no body, a nested query
   key, a repeated key, a form post (`done-when.05`). Fix one cause per run.
7. **Report.** Keep the report with the upgrade; say what the corpus does not reach.

## Rules in this pack

Ids are short; the full id is `express4-to-express5/<id>`. Cite them in your mapping rows.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (7) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (6) |
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (6) |
| [mappings/routing.md](mappings/routing.md) | port, fix | routing | `routing.*` (6) |
| [mappings/request.md](mappings/request.md) | port, fix | query, body, params | `request.*` (8) |
| [mappings/response.md](mappings/response.md) | port, fix | responses | `response.*` (8) |
| [mappings/errors.md](mappings/errors.md) | port, fix | errors | `errors.*` (3) |
| [mappings/dependencies.md](mappings/dependencies.md) | plan, port | dependencies | `deps.*` (3) |

## Where to run it

Run the proof in containers on a CI runner or a throw-away host, not against production: the corpus writes and deletes.
`docs/api-proofs.md` in the rewrite-anything repository describes the hosted workflow.
