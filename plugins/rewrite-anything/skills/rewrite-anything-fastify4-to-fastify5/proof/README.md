# Proof

Pre-registered in [PREREG.md](PREREG.md): wealth-tracker's server (MIT, pinned at a362316d), Fastify 4.29.1 and its five
`@fastify` plugins upgraded in place to Fastify 5, 115 requests with generated probes, the access matrix and the SQLite tables of
both sides. The proof folder is [examples/api-fastify4-to-fastify5](../../../examples/api-fastify4-to-fastify5/).

The pack's status comes from the proof ledger (`rwa ledger show fastify4-to-fastify5`), written only by the hosted run on `main`.

## Result

No run of a port yet. The three scouts and what they changed are in PREREG, amendment 2.

Read before the port, against the order the pre-registration set: the scouts' results were read before any port file was
written (it said after the port's first hosted run), because the A/A run failed and the rig had to be fixed first. Port
changes that answer a difference only a scout showed are marked "learned from a scout" in [PORT-LOG.md](PORT-LOG.md).

The mask on nine export timestamps (amendment 2) is temporary: it goes when the timestamp normaliser reads Sequelize's
SQLite shape (pull request #1162), followed by a new A/A run, both noted in a later amendment.

## Not covered

- The client (a Vue single-page application) and its build: a fixed stand-in folder is served in its place.
- AI advice with a key (an outside API), the rate limiter's 429 and ban answers, session expiry, timing, concurrency, performance.
- JSON schemas and type providers, redirects, trailers, `reply.sent`, `request.connection`, decorators, custom HTTP methods: the
  application uses none of them; a few are planted defects only.
- The nine timestamp values of the backup export (masked, PREREG amendment 2).
- Other Fastify 4 versions than 4.29.1, other Node versions than 22, Bun (upstream's image runs the compiled server with Bun).
