# Mappings and their evidence

Every mapping in this pack points at evidence: a proof run, a sample port, or an upstream doc.

| Mapping | What it covers | Evidence |
|---|---|---|
| [plugins.md](plugins.md) | plugin majors, helmet defaults, static dotfiles, headers and non-canonical paths, multipart options, cookie serialisation | [Fastify V5 migration guide](https://fastify.dev/docs/latest/Guides/Migration-Guide-V5/); the published packages of each plugin (their `fastify-plugin` metadata and `package.json`); helmet 6.2.0 and 8.1.0 `index.cjs`; the release notes of @fastify/static v10.0.0 and v11.0.0 and @fastify/multipart v8.0.0 |
| [request.md](request.md) | semicolon delimiter, DELETE with an empty JSON body, params prototype, host and hostname, full schemas, date-time formats, malformed JSON and 415 messages | [Fastify V5 migration guide](https://fastify.dev/docs/latest/Guides/Migration-Guide-V5/) (each row names its section); for the semicolon delimiter also fastify 4.29.1 and 5.0.0 `lib/configValidator.js` and find-my-way 8.2.2 `lib/url-sanitizer.js`; for the body answers fastify 4.29.1 `lib/handleRequest.js`, `lib/contentTypeParser.js`, `lib/errors.js` and 5.12.10 `lib/handle-request.js`, `lib/content-type-parser.js`, `lib/errors.js`, `lib/reply.js`, secure-json-parse 2.7.0 `index.js` |
| [response.md](response.md) | `reply.redirect`, `reply.sent`, trailers, `elapsedTime` | [Fastify V5 migration guide](https://fastify.dev/docs/latest/Guides/Migration-Guide-V5/) |
| [server.md](server.md) | logger, `listen`, removed methods, HEAD routes, decorators, plugin signatures, route options, versioning, `hasRoute`, `request.connection`, default route | [Fastify V5 migration guide](https://fastify.dev/docs/latest/Guides/Migration-Guide-V5/) |
| [dependencies.md](dependencies.md) | Node version, what to bump and what to keep, type providers | [Fastify V5 migration guide](https://fastify.dev/docs/latest/Guides/Migration-Guide-V5/) |
