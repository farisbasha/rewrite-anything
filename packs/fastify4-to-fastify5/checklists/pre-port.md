---
when: phase=plan|scaffold, mode=api
level: should
check: review
evidence: https://fastify.dev/docs/latest/Guides/Migration-Guide-V5/
---
# Before the port

- pre-port.01 The original builds and runs on this machine with its own lock file, on Node 20 or later (`deps.01`).
- pre-port.02 Tests of the original pass, or the failing ones are listed.
- pre-port.03 The same seed data, or the same empty start, is available to both sides.
- pre-port.04 List every plugin the server registers and read the `fastify: '...'` range in each one's `fastify-plugin` metadata: each `'4.x'` is a `plugins.01` bump, each other range a `plugins.02` decision.
- pre-port.05 Grep the server options and routes for `schema`, `logger:`, `listen(`, `redirect(`, `reply.sent`, `getResponseTime`, `request.connection`, `routerPath`, `routeConfig`, `context`, `hasOwnProperty`, `hostname`, `decorateRequest`/`decorateReply`, `version:`, `addHttpMethod` and the removed method names: each hit names its rule.
- pre-port.06 Grep the clients (or the access logs) for `;` right after a path (`/items;key=value`) and for `DELETE` requests sent with a JSON content type and no body: `request.01`, `request.02`.
- pre-port.07 Note the helmet, cookie and static options the original passes and the ones it leaves at their defaults: the defaults are what moves (`plugins.03` to `plugins.07`).
