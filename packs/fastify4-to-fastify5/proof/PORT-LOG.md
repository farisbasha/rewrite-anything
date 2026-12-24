# Port log: fastify4-to-fastify5

Written while preparing the pre-registration and during the port. The first entries came before any port file.

## What I read

- This repository: AGENTS.md, the pack cards in harness/contrib/pack/ and pack-api.md, packs/wanted.yaml, the proof folders of
  packs/express4-to-express5 and packs/prisma7-to-prisma8, scripts/api-proof/, docs/api-mode.md (corpus, captures,
  comparators, database adapters), src/modes/api/replay/ (one reset per run, then the corpus and the probes; `fetch` as the
  client), the fastify and koa detectors.
- The original at a362316d, folder `server/`: package.json and yarn.lock, src/index.ts, src/register.ts, src/routes/,
  src/controllers/, src/models/, src/middleware/auth.ts, src/helper/.
- Upstream: the Fastify "V5 Migration Guide" (fastify/fastify `docs/Guides/Migration-Guide-V5.md`), the Fastify LTS table, the
  published packages of @fastify/cookie 8.3.0 and 11.1.6, @fastify/helmet 10.1.1 and 13.2.1, @fastify/multipart 7.7.3 and
  10.1.10, @fastify/rate-limit 8.1.1 and 11.3.1, @fastify/static 7.0.4 and 11.0.0, fastify-xml-body-parser 2.2.0 and 3.0.0,
  helmet 6.2.0 and 8.1.0, and the release notes of each plugin major in between.

## Log

1. Choosing the application: Fastify 4 APIs that are popular, permissive, offline in Docker and still on Fastify 4 at a
   commit with a lock file. wealth-tracker registers five `@fastify` plugins with helmet at its defaults, sets a session
   cookie, serves static files, and deletes by a JSON body. PREREG lists the rejected candidates.
2. Before the port, in the published packages: each of the five plugins at the original's lock declares `fastify: '4.x'`
   through `fastify-plugin`, so a bump of `fastify` alone cannot start; their newest majors declare `'5.x'`.
   `fastify-xml-body-parser` 2.2.0 declares `'>=3.0.0'`. Rules `plugins.01`, `plugins.02`, `deps.02`.
3. Before the port, helmet 6.2.0 and 8.1.0 `index.cjs`: the embedder policy is on by default in 6 and off in 8
   (`case undefined` moved), `DEFAULT_MAX_AGE` went from 180 to 365 days. Rule `plugins.03`.
4. Before the port, the release notes: @fastify/static 11.0.0 ignores dotfiles by default (PREREG amendment 1), 10.0.0 lets
   `setHeaders` override `send`'s headers; @fastify/multipart 8.0.0 removed `addToBody`. Rules `plugins.04` to `plugins.06`.
5. Corpus: the replay client is `fetch`, which refuses `TRACE`; the http group sends `MKCOL` (PREREG amendment 1).

## Turned into rules

- `plugins.01`, `plugins.02`, `deps.02`: from entry 2
- `plugins.03`: from entry 3
- `plugins.04`, `plugins.05`, `plugins.06`: from entry 4

## Not turned into rules

- Entries 1 and 5 are about choosing the application and writing the corpus; they are in PREREG.
