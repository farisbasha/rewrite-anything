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
| request.01 | `/items;size=2` routes as `/items` with the query `size=2` (`useSemicolonDelimiter` true by default: find-my-way ends the path at `;`) | `Fastify({ useSemicolonDelimiter: true })` if any client puts `;` after a path (`;jsessionid=...` and the like), or the change is decided and written down | Fastify 5 defaults it to false: the whole `/items;size=2` is the path and answers with the not-found handler. Inside a query string `;` was never a separator, on either major (`?a=1;b=2` is the one key `a`). Evidence: the guide ("useSemicolonDelimiter false by default"), `lib/configValidator.js` of fastify 4.29.1 and 5.0.0, `lib/url-sanitizer.js` of find-my-way 8.2.2. The guide gives only the new default; read alone it suggests `;` separated query pairs, which it never did. |
| request.02 | a `DELETE` with `Content-Type: application/json` and an empty body reaches the handler with `request.body` undefined | if clients send it and the original's answer must stay: replace the `application/json` parser so that an empty body on `DELETE` gives `undefined` again, with Fastify's own parser for everything else | Fastify 5 answers 400 `FST_ERR_CTP_EMPTY_JSON_BODY` before the handler. Guide: "Remove support for DELETE with a Content-Type: application/json header and an empty body" (fastify#5419). |
| request.03 | `request.params` has `Object.prototype`: `request.params.hasOwnProperty('id')` | `Object.hasOwn(request.params, 'id')` | The params object has no prototype: the call throws `TypeError`, a 500. Guide: "The parameters object no longer has a prototype". |
| request.04 | `request.hostname` is `host:port` | `request.host` for `host:port`, `request.hostname` for the name, `request.port` | Guide: "Requests now have host, hostname, and port". |
| request.05 | shorthand schemas (`querystring: { name: { type: 'string' } }`), `jsonShortHand` | full JSON schemas with `type: 'object'` and `properties` for `querystring`, `params`, `body` and `response` | Fastify 5 rejects the route at start. Guide: "Full JSON Schema is now required". |
| request.06 | `format: 'date-time'` and `'time'` accept a value without a timezone | `'iso-date-time'` and `'iso-time'` where the timezone is optional | ajv-formats now enforces the timezone: a request that passed validation now answers 400. Guide: "time and date-time formats enforce timezone". |
