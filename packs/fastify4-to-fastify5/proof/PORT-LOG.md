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
6. The scouts (PREREG amendment 2), read before any port file. The bump-plugins scout showed `?size=2;page=2` the same on both
   sides, against my `request.01`. In fastify 4.29.1 `useSemicolonDelimiter` (default true, `lib/configValidator.js`) only
   reaches find-my-way, and find-my-way 8.2.2 (`lib/url-sanitizer.js`) uses it to end the path at `;`; fastify 5.0.0 makes
   the default false. So the change is about `/path;key=value`, never about pairs inside a query. `request.01`,
   `pre-port.06` and `done-when.05` rewritten from those files.
7. The A/A scout: the backup export returns Sequelize's SQLite timestamps (`2026-12-24 18:24:32.776 +00:00`), which the
   timestamp normaliser does not read, so they are noise; masked for those nine paths only (PREREG amendment 2). Not a
   Fastify rule.
8. Two differences of the bump-plugins scout that no rule predicted: the malformed-JSON 400 body (new `code`
   `FST_ERR_CTP_INVALID_JSON_BODY` and message) and the 415 wording. Learned from a scout, not a document: they become rules
   only after I open the Fastify source for each, and any port change for them says so.
9. The port, written whole before any run of it. `package.json` raises `fastify` and the five plugins of `plugins.01`; the
   lock is the one yarn resolved on the bump-plugins scout (build log of run 51641932029): of the application's own
   dependencies only those six moved (`deps.02`). The original's lock also carried `@fastify/swagger` and `swagger-ui`
   entries that nothing declares; yarn dropped them.
10. Server and plugin options: `useSemicolonDelimiter: true` (`request.01`), helmet 6's embedder policy and HSTS age as
   explicit options (`plugins.03`), `dotfiles: 'allow'` for `@fastify/static` (`plugins.04`). No other API in the original
   changed: no schemas, redirects, `reply.sent`, `request.connection`, route options, decorators or `hasOwnProperty`.
11. Bodies (`keepFastify4BodyAnswers` in `src/index.ts`). For `request.02` I read where Fastify 4 decides to parse a body:
   `lib/handleRequest.js` of 4.29.1 skips the parser for a `DELETE` or `OPTIONS` without `Content-Length` and
   `Transfer-Encoding`, so the replacement parser returns `undefined` for exactly that request. For the two scout-only
   differences (entry 8), learned from a scout and then checked in the source: `lib/contentTypeParser.js` of 4.29.1 passes
   secure-json-parse's `SyntaxError` on with `statusCode = 400`, 5.12.10 throws `FST_ERR_CTP_INVALID_JSON_BODY`
   (`request.07`); `lib/errors.js` has `'Unsupported Media Type: %s'` in 4.29.1 and `'Unsupported Media Type'` in 5.12.10,
   and `lib/reply.js` of 5.12.10 runs `onError` hooks on the error before the default handler (`request.08`). Valid JSON
   still went through `getDefaultJsonParser('error', 'error')`, so prototype poisoning was still refused, but with
   Fastify 5's `FST_ERR_CTP_INVALID_JSON_BODY`, not Fastify 4's answer: corrected in entry 15.
12. Planted defects (`rig/mutants.json`). `fastify-xml-body-parser` 3.0.0 depends on `@nodable/flexible-xml-parser`, not on
   fast-xml-parser 5 as PREREG says (amendment 3). A defect patches one file, so `xml-parser-bumped` replaces the plugin's
   block in `yarn.lock` with the 3.0.0 resolution and the ten blocks of its new tree, each from the registry's metadata.

13. The corrected http/108 (`/api//heart`, PREREG amendment 5) answered 404 on Fastify 4 and 403
   `FST_STATIC_FORBIDDEN_PATH` on Fastify 5 (run 51659376328). Learned from the port's proof run, then checked in the
   source: `index.js` of `@fastify/static` 11.0.0 refuses a non-canonical path (`isNonCanonicalPathname`) before it looks
   for a file, and its routes hand errors to `fastify.errorHandler` of the scope the plugin was registered in. The port
   registers the plugin in its own scope whose error handler calls `reply.callNotFound()` for that one code and rethrows
   every other error (`plugins.08`). A file under a non-canonical path is not served, where version 7 served it: kept on
   purpose, it is the plugin's guard.
14. Planted defects, first run (51650318970): `xml-parser-bumped` did not build, because yarn checks a lock entry against
   its range in `package.json` and a defect patches one file. Removed from `rig/mutants.json`, reported as not run (PREREG
   amendment 4).

15. The review of the port found the `__proto__` case of entry 11 (PREREG amendment 11): Fastify 4's parser runs
   secure-json-parse with both actions `'error'` and passes its `SyntaxError` on with status 400, so a poisoned body
   answers "Object contains forbidden prototype property" with no `code`; the port's `JSON.parse` pre-check let it through
   to Fastify 5's parser, which answers `FST_ERR_CTP_INVALID_JSON_BODY`. The parser now runs secure-json-parse itself the
   same way, and `secure-json-parse` is declared with the range the lock already resolves. The same review: a bodiless
   `DELETE` or `OPTIONS` with a content type other than JSON is not restored (disclosed in `request.02`), and with no
   `Content-Type` at all Fastify 4's 415 message reads "Unsupported Media Type: undefined" (`request.08`).

## Turned into rules

- `plugins.01`, `plugins.02`, `deps.02`: from entry 2
- `plugins.03`: from entry 3
- `plugins.04`, `plugins.05`, `plugins.06`: from entry 4
- `request.01`, `pre-port.06`, `done-when.05` (rewritten): from entry 6
- `request.02` (made exact), `request.07`, `request.08`: from entry 11 (the last two learned from a scout)
- `plugins.08`: from entry 13 (learned from the port's proof run)
- `request.07` (the `__proto__` case), `request.02` and `request.08` (the cases not restored): from entry 15 (learned
  from the review of the port)

## Not turned into rules

- Entries 1, 5 and 7 are about choosing the application, the corpus and the rig; they are in PREREG.
- Entries 9, 10 and 12 apply rules that existed; entries 12 and 14 are about the defect runner.
