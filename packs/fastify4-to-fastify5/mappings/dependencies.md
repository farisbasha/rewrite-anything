---
when: phase=plan|port, mode=api
level: must
check: rwa prove api
evidence: https://fastify.dev/docs/latest/Guides/Migration-Guide-V5/
---
# Fastify 4 to Fastify 5: dependencies

| id | Fastify 4 | Fastify 5 | Why |
|---|---|---|---|
| deps.01 | Node 14 to 22 | Node 20 or later | Guide: "Long Term Support Cycle": Fastify 5 supports Node.js 20 and later. Change the runtime in its own step, before the bump. |
| deps.02 | `"fastify": "^4.x"` and the `@fastify/*` plugins at their Fastify 4 majors | `fastify` and those plugins raised together (`plugins.01`), the lock updated by the package manager; every other locked version kept | One cause per difference: anything else that moves makes a finding ambiguous. |
| deps.03 | a type provider with one `output` type | `@fastify/type-provider-typebox` or `-json-schema-to-ts` at their Fastify 5 releases; a custom provider declares `validator` and `serializer` | Guide: "Type Providers now differentiate between validator and serializer schemas". |
