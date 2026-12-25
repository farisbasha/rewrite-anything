---
when: phase=port|fix, mode=api
level: must
check: rwa prove api
evidence: https://fastify.dev/docs/latest/Guides/Migration-Guide-V5/
---
# Fastify 4 to Fastify 5: the server and its routes

Most of these stop the start or throw on the first request; the guide marks several as deprecated in Fastify 4, so the
Fastify 4 warnings (`FSTDEP...`) in the original's log list the places to change.

| id | Fastify 4 | Fastify 5 | Why |
|---|---|---|---|
| server.01 | `Fastify({ logger: pinoInstance })` | `Fastify({ loggerInstance: pinoInstance })`; `logger` takes options only | Guide: "New logger constructor signature". |
| server.02 | `fastify.listen(8000)`, `listen(port, host, cb)` | `fastify.listen({ port: 8000, host })` | Guide: "Changes to the .listen() method" (`FSTDEP011`). |
| server.03 | routes for `PROPFIND`, `PROPPATCH`, `MKCOL`, `COPY`, `MOVE`, `LOCK`, `UNLOCK`, `TRACE`, `SEARCH` | `fastify.addHttpMethod('PROPFIND', { hasBody: true })` before the route | They are no longer built in. Guide: "Removal of some non-standard HTTP methods". |
| server.04 | a custom `HEAD` route registered after its `GET` with `exposeHeadRoutes: true` | register the `HEAD` route before the `GET` | Guide: "HEAD routes requires to register before GET when exposeHeadRoutes: true". |
| server.05 | `decorateRequest('x', { ... })` or an array | `decorateRequest('x')` and set it per request in `onRequest`, or a getter | A shared reference type is refused. Guide: "Removed support from reference types in decorators". |
| server.06 | an `async` plugin that also calls `done` | either `async` without `done`, or a callback plugin | Guide: "Plugins cannot mix callback/promise API anymore". |
| server.07 | `request.context`, `request.routeSchema`, `request.routeConfig`, `request.routerPath`, `request.routerMethod`, `reply.context` | `request.routeOptions.config`, `.schema`, `.url`, `.method`; `reply.routeOptions` | Guide: "Streamlined access to route definition". |
| server.08 | `{ version: '1.2.0' }` on a route, `versioning` on the server | `{ constraints: { version: '1.2.0' } }` | Guide: "Constraints for route versioning signature changes". |
| server.09 | `fastify.hasRoute({ url, method })` that relied on its own matching | it now matches as `find-my-way` does; check each call | Guide: "fastify.hasRoute() now matches the behavior of find-my-way". |
| server.10 | `request.connection` | `request.socket` | Guide: "Removed request.connection". |
| server.11 | `fastify.getDefaultRoute()`, `setDefaultRoute()` | `setNotFoundHandler` | Guide: "Removes getDefaultRoute and setDefaultRoute methods". |
