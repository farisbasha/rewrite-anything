---
when: phase=port|fix, mode=api
level: must
check: rwa prove api
evidence: https://fastify.dev/docs/latest/Guides/Migration-Guide-V5/
---
# Fastify 4 to Fastify 5: the request

Nothing here fails at start: the differences show in answers. Put the server options in place before any endpoint is compared.

| id | Fastify 4 | Fastify 5 | Why |
|---|---|---|---|
| request.01 | `?a=1;b=2` is two keys (`useSemicolonDelimiter` true by default) | `Fastify({ useSemicolonDelimiter: true })` if any client sends `;` in a query, or the change is decided and written down | The default is now false (RFC 3986): `a` becomes `'1;b=2'`, so filters and pagination read other values. Guide: "useSemicolonDelimiter false by default". |
| request.02 | a `DELETE` with `Content-Type: application/json` and an empty body reaches the handler with `request.body` undefined | if clients send it and the original's answer must stay: replace the `application/json` parser so that an empty body on `DELETE` gives `undefined` again, with Fastify's own parser for everything else | Fastify 5 answers 400 `FST_ERR_CTP_EMPTY_JSON_BODY` before the handler. Guide: "Remove support for DELETE with a Content-Type: application/json header and an empty body" (fastify#5419). |
| request.03 | `request.params` has `Object.prototype`: `request.params.hasOwnProperty('id')` | `Object.hasOwn(request.params, 'id')` | The params object has no prototype: the call throws `TypeError`, a 500. Guide: "The parameters object no longer has a prototype". |
| request.04 | `request.hostname` is `host:port` | `request.host` for `host:port`, `request.hostname` for the name, `request.port` | Guide: "Requests now have host, hostname, and port". |
| request.05 | shorthand schemas (`querystring: { name: { type: 'string' } }`), `jsonShortHand` | full JSON schemas with `type: 'object'` and `properties` for `querystring`, `params`, `body` and `response` | Fastify 5 rejects the route at start. Guide: "Full JSON Schema is now required". |
| request.06 | `format: 'date-time'` and `'time'` accept a value without a timezone | `'iso-date-time'` and `'iso-time'` where the timezone is optional | ajv-formats now enforces the timezone: a request that passed validation now answers 400. Guide: "time and date-time formats enforce timezone". |
