# Proof

Pre-registered in [PREREG.md](PREREG.md): wealth-tracker's server (MIT, pinned at a362316d), Fastify 4.29.1 and its five
`@fastify` plugins upgraded in place to Fastify 5, 116 requests with generated probes, the access matrix and the SQLite tables of
both sides. The proof folder is [examples/api-fastify4-to-fastify5](../../../examples/api-fastify4-to-fastify5/).

The pack's status comes from the proof ledger (`rwa ledger show fastify4-to-fastify5`), written only by the hosted run on `main`.

## Result

No run of a port yet. The three scouts and what they changed are in PREREG, amendment 2.

Read before the port, against the order the pre-registration set: the scouts' results were read before any port file was
written (it said after the port's first hosted run), because the A/A run failed and the rig had to be fixed first. Port
changes that answer a difference only a scout showed are marked "learned from a scout" in [PORT-LOG.md](PORT-LOG.md). The
patches of the planted defects (`rig/mutants.json`) came with the port commit (24 December, 19:10Z), after the scouts were
read; the defects themselves were fixed in PREREG before.

Rules: 4 of 8 differences predicted (the embedder policy, the HSTS max-age, the empty-body `DELETE`, the dotfile). Missed,
three in the scouts: the path semicolon (`request.01` was wrong, amendment 2), the malformed-JSON `code` and message, the 415
wording; and one in the port's proof run: the 403 of `@fastify/static` 11 on a non-canonical path (`plugins.08`, amendment 5).

Every request carries its session cookie in its own `Cookie` header, a workaround for #1172 (PREREG amendment 5).

The mask on nine export timestamps (amendment 2) is temporary: it goes when the timestamp normaliser reads Sequelize's
SQLite shape (pull request #1162), followed by a new A/A run, both noted in a later amendment.

## Not covered

- The client (a Vue single-page application) and its build: a fixed stand-in folder is served in its place.
- AI advice with a key (an outside API), the rate limiter's 429 and ban answers, session expiry, timing, concurrency, performance.
- Fastify 5 changes the application does not reach, so the rules for them rest on the migration guide only: full JSON
  schemas and `jsonShortHand`, type providers, `date-time` and `time` formats with a timezone, the logger options (no logger
  instance), `listen()` with one options object, trailers, `request.routeOptions` in place of `routeConfig` and
  `routeSchema`, the `reply.redirect(url, code)` signature, `reply.sent`, version constraints, the order of `HEAD` routes,
  `request.connection`, `reply.getResponseTime()`, `hasRoute`, reference types in decorators, mixing callback and promise
  plugins, `request.host`, `hostname` and `port`, `getDefaultRoute` and `setDefaultRoute`, custom HTTP methods, Node 20 or
  newer.
- The nine timestamp values of the backup export (masked, PREREG amendment 2).
- Other Fastify 4 versions than 4.29.1, other Node versions than 22, Bun (upstream's image runs the compiled server with Bun).
