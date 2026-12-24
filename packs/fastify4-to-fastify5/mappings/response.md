---
when: phase=port|fix, mode=api
level: must
check: rwa prove api
evidence: https://fastify.dev/docs/latest/Guides/Migration-Guide-V5/
---
# Fastify 4 to Fastify 5: the reply

| id | Fastify 4 | Fastify 5 | Why |
|---|---|---|---|
| response.01 | `reply.redirect(301, '/new')` | `reply.redirect('/new', 301)` | The signature is now `(url, code?)`. Guide: "reply.redirect() has a new signature" (deprecated in v4 as `FSTDEP021`). |
| response.02 | `reply.sent = true` before writing to `reply.raw` | `reply.hijack()` | `reply.sent` is read-only. Guide: "Modifying reply.sent is now forbidden". |
| response.03 | a trailer function that returns its value synchronously | an `async` trailer function, or one that takes a callback | Guide: "Direct return of trailers has been removed". |
| response.04 | `reply.getResponseTime()` | `reply.elapsedTime` | Guide: "reply.getResponseTime() has been removed". |
