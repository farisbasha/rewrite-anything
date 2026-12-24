---
name: rewrite-anything-fastify4-to-fastify5
description: Upgrade a Fastify 4 backend to Fastify 5 in place, with its @fastify plugins, and check every response against the Fastify 4 original with `rwa prove api`. Use when asked to upgrade, migrate or port a Fastify 4 service to Fastify 5, or when a `fastify@5` bump stops the start with a plugin version mismatch or changes headers, query parsing or DELETE answers.
---

# Fastify 4 to Fastify 5

You upgrade a running Fastify 4 service to Fastify 5 in place. The Fastify 4 build keeps running as the reference; `rwa prove
api` replays one request corpus against both and compares status, headers, cookies and body of every answer, the access matrix
and the database rows. The upgrade is done when the Fastify 5 service starts and the same requests return the same responses
from both.

Status: experimental until a proof run from `main` is in the ledger (see `proof/README.md`). The proof is measured on one
application (wealth-tracker's server: 31 routes, SQLite through Sequelize, a session cookie, helmet, rate limiting, static
files). It does not cover schemas and type providers, redirects, websockets, streaming or performance. Its scout runs were
read before the port was written, against the order its pre-registration set (`proof/PREREG.md`, amendment 2).

## Guardrails

- Do not change the Fastify 4 original. It is the reference.
- Raise `fastify` and the `@fastify/*` plugins that declare `fastify: '4.x'` together, and let the package manager update the
  lock; keep every other locked version (`deps.02`).
- Change only what Fastify 5 or a plugin's new major needs, with a comment naming the change (`per-unit.05`).
- A plugin default that changed is restored as an explicit option or kept on purpose and written down, never left to chance.
- The upgrade is done only when the same requests return the same responses from both builds.
- Keep a `MAPPING.md` next to the service: every changed line and the rule id it follows.

## How to work

The rewrite-anything kernel (K1 to K10) applies: the proof decides, a person decides waivers.

1. **Inventory.** Run `pre-port.04` to `pre-port.07`: plugin ranges, removed APIs, clients that send `;` or empty JSON
   deletes, the plugin options left at their defaults.
2. **Run the original once** from its lock file and call it with the corpus. Read the answers and the `FSTDEP` warnings in
   its log before you change a line.
3. **Bump** `fastify` and the plugins of `plugins.01` in one step and start the service. If it does not start, the error names
   the plugin (`plugins.01`, `plugins.02`) or the route (`request.05`, `server.*`).
4. **Server options and plugin options first**: `request.01`, `request.02`, `request.07`, `request.08`, `plugins.03`,
   `plugins.04`, then the cookies (`plugins.07`).
5. **Then the handlers**: `request.03`, `request.04`, `response.*`, `server.*`.
6. **Compare.** `npx rewrite-anything prove api --config <config>`, with requests that reach each rule (`done-when.05`). Fix
   one cause per run.
7. **Report.** Keep the report with the upgrade; say what the corpus does not reach.

## Rules in this pack

Ids are short; the full id is `fastify4-to-fastify5/<id>`. Cite them in your mapping rows.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (7) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (6) |
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (6) |
| [mappings/plugins.md](mappings/plugins.md) | plan, port, fix | plugins, headers, cookies, static files | `plugins.*` (7) |
| [mappings/request.md](mappings/request.md) | port, fix | query, body, params, schemas | `request.*` (8) |
| [mappings/response.md](mappings/response.md) | port, fix | replies | `response.*` (4) |
| [mappings/server.md](mappings/server.md) | port, fix | server options, routes, plugins | `server.*` (11) |
| [mappings/dependencies.md](mappings/dependencies.md) | plan, port | dependencies | `deps.*` (3) |

## Where to run it

Run the proof in containers on a CI runner or a throw-away host, not against production: the corpus writes and deletes.
`docs/api-proofs.md` in the rewrite-anything repository describes the hosted workflow.
