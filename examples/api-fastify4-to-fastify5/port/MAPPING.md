# Mapping: wealth-tracker server, Fastify 4 to Fastify 5

The original is nicejade/wealth-tracker `server/` at a362316d (MIT). Every changed line and the rule of
`packs/fastify4-to-fastify5` it follows.

| File | Change | Rule |
|---|---|---|
| `package.json` | `fastify` ^5.12.10; `@fastify/cookie` ^11.1.6, `@fastify/helmet` ^13.2.1, `@fastify/multipart` ^10.1.10, `@fastify/rate-limit` ^11.3.1, `@fastify/static` ^11.0.0 | `plugins.01`, `deps.02` |
| `yarn.lock` | resolved by yarn for those ranges; every other dependency of the application at its locked version | `deps.02` |
| `src/index.ts` | `Fastify({ logger: true, useSemicolonDelimiter: true })` | `request.01` |
| `src/index.ts` | `dotfiles: 'allow'` in the `@fastify/static` options | `plugins.04` |
| `src/index.ts` | `keepFastify4BodyAnswers`: the `application/json` parser returns `undefined` for a bodiless `DELETE`/`OPTIONS` (the JSON case only: one with another content type now reaches that type's parser, not restored), hands an empty body to Fastify's own parser, and runs secure-json-parse on every other body with both poisoning actions `'error'`, passing its error on with status 400 | `request.02`, `request.07` |
| `package.json` | `secure-json-parse` ^4.0.0 declared, the range Fastify 5 asks for, so the lock's 4.1.1 serves it | `request.07`, `deps.02` |
| `src/index.ts` | `onError` hook: the 415 message names the content type | `request.08` |
| `src/index.ts` | `@fastify/static` in its own scope; its error handler answers `FST_STATIC_FORBIDDEN_PATH` with the not-found handler | `plugins.08` |
| `src/register.ts` | helmet: `crossOriginEmbedderPolicy: true`, `strictTransportSecurity: { maxAge: 15552000, includeSubDomains: true }` | `plugins.03` |

Unchanged on purpose: `fastify-xml-body-parser` 2.2.0 (declares `fastify: '>=3.0.0'`, `plugins.02`), the cookie, multipart and
rate-limit options (no change of theirs is reached; `plugins.06`, `plugins.07`), every route and controller.
