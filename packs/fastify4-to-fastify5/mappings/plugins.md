---
when: phase=plan|port|fix, mode=api
level: must
check: rwa prove api
evidence: https://fastify.dev/docs/latest/Guides/Migration-Guide-V5/
---
# Fastify 4 to Fastify 5: plugins

A plugin wrapped with `fastify-plugin` names the Fastify versions it supports, and Fastify refuses to load it on another
major. So the `@fastify/*` plugins move with the core, and each of their new majors brings its own defaults: those change
answers (headers, cookies, static files) without failing at start. Fix them before comparing any endpoint.

| id | Fastify 4 | Fastify 5 | Why |
|---|---|---|---|
| plugins.01 | `@fastify/cookie` 8, `@fastify/helmet` 10, `@fastify/multipart` 7, `@fastify/rate-limit` 8, `@fastify/static` 7 (each declares `fastify: '4.x'`) | the newest major that declares `fastify: '5.x'`: cookie 11, helmet 13, multipart 10, rate-limit 11, static 11 (24 December 2026), raised in the same step as `fastify` | A Fastify 4 plugin stops the start with `FST_ERR_PLUGIN_VERSION_MISMATCH`. Checked in the published packages: each of the five old majors declares `'4.x'`, each new one `'5.x'`. |
| plugins.02 | a third-party plugin | read its `fastify-plugin` metadata (`fastify: '...'`) before bumping it: keep it when its range already includes 5 | `fastify-xml-body-parser` 2.2.0 declares `'>=3.0.0'` and loads on Fastify 5; its 3.0.0 replaces fast-xml-parser 4 with `@nodable/flexible-xml-parser` 1 (the published `package.json` of both, checked), a change of its own (planted defect `xml-parser-bumped`, which could not be planted: PREREG amendment 4). |
| plugins.03 | `@fastify/helmet` 10 (helmet 6) with default options: `Cross-Origin-Embedder-Policy: require-corp` and `Strict-Transport-Security: max-age=15552000; includeSubDomains` on every response | `@fastify/helmet` 13 (helmet 8) with `crossOriginEmbedderPolicy: true` and `strictTransportSecurity: { maxAge: 15552000, includeSubDomains: true }`, unless you decide to take helmet 8's headers on purpose | helmet 7 turned the embedder policy off by default, helmet 8 raised the HSTS max-age to 365 days (`DEFAULT_MAX_AGE` in helmet 6.2.0 and 8.1.0, checked). Browsers act on both headers. |
| plugins.04 | `@fastify/static` 7 serves files under dot folders (`.well-known/`) | `dotfiles: 'allow'` in the static options if the original served any | `@fastify/static` 11.0.0 defaults `dotfiles` to `'ignore'` (release notes of v11.0.0): those paths now fall through to the not-found handler. |
| plugins.05 | `@fastify/static` `setHeaders` could not replace the headers `send` sets | check every header `setHeaders` sets against the original | `@fastify/static` 10.0.0: "allow setHeaders to override send headers" (release notes of v10.0.0). |
| plugins.06 | `@fastify/multipart` `addToBody` | `attachFieldsToBody`; with `'keyValues'` files arrive as buffers | `@fastify/multipart` 8.0.0 removed `addToBody` (release notes of v8.0.0). |
| plugins.07 | `@fastify/cookie` 8 on `cookie` 0.5 | `@fastify/cookie` 11 on `cookie` 2: send a request that sets each cookie and compare the `Set-Cookie` attributes (`Max-Age`, `Expires`, `Path`, `SameSite`, `HttpOnly`, `Secure`) | The serialiser changed two majors (the plugins' `package.json`, checked); the comparator reads every attribute. |
| plugins.08 | `@fastify/static` 7: a non-canonical path (`//`, a `.` segment) finds no file and the not-found handler answers | `@fastify/static` 11 answers 403 `FST_STATIC_FORBIDDEN_PATH` first: if clients may send such paths and the original's answer must stay, register the plugin in its own scope with an error handler that calls `reply.callNotFound()` for that code and passes every other error on; keep the guard (no file is served through such a path, where version 7 served it) | `index.js` of `@fastify/static` 11.0.0 checks `isNonCanonicalPathname` before it looks for a file, and its routes hand errors to the error handler of the scope it was registered in (checked). Learned from the port's proof run, then checked in the source (PORT-LOG entry 13). |
