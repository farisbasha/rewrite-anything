# Pre-registration: fastify4-to-fastify5

Written 24 December 2026, **before any line of the port exists and before any run**. It is committed on its own; the rig,
the corpus and the pack's rules come in later commits of the same pull request, and two scout runs follow them (below). After
the port starts, nothing above "Amendments" changes: changes are dated amendments. Cards: `harness/contrib/pack/1-original.md`,
`harness/contrib/pack/2-prereg.md`, `harness/contrib/pack-api.md`.

Why this pair: Fastify 4 reached the end of its support on 30 June 2025 (the Fastify LTS table), and the upgrade looks like a
version bump. It is not one, for two reasons. Every `@fastify/*` plugin built for Fastify 4 declares `fastify: '4.x'` through
`fastify-plugin` and refuses to load on Fastify 5, so the plugins move a major with the core, and each new major brings its own
defaults (security headers, cookie serialisation, static file headers). And the core changes answers without failing at start:
`useSemicolonDelimiter` is now false (`?a=1;b=2` is one key), a `DELETE` with `Content-Type: application/json` and an empty body
is now rejected, the params object has no prototype, full JSON schemas are required, `reply.redirect(code, url)` became
`reply.redirect(url, code)`, and a few non-standard HTTP methods are gone. The port changes only what Fastify 5 needs.

## Application

- Repository: https://github.com/nicejade/wealth-tracker, folder `server/`
- Commit: a362316dd23014db1a24672916b060a18ac40922 (24 December 2026, the head of `main`)
- Licence: MIT, `LICENSE` at that commit (copyright 2024 JadeYang). `server/package.json` also says `"license": "MIT"`.
- What it is and who uses it: Wealth Tracker (生财有迹), a self-hosted personal asset tracker: assets and their history,
  goals, notes ("insights") with a calendar, custom currencies, backup export and import, an optional access password with a
  session cookie, and AI advice through an OpenAI-compatible API. 922 stars and 79 forks on 24 December 2026; it ships a
  Docker image and a desktop build, and it is maintained (commits every week).
- Stack (from `server/yarn.lock`): Fastify 4.29.1, `@fastify/cookie` 8.3.0, `@fastify/helmet` 10.1.1 (helmet 6),
  `@fastify/multipart` 7.7.3, `@fastify/rate-limit` 8.1.1, `@fastify/static` 7.0.4, `fastify-plugin` 5.0.1,
  `fastify-xml-body-parser` 2.2.0, Sequelize 6.37.7 on SQLite (`sqlite3` 5.1.7), `bcrypt` 6.0.0, TypeScript run with `tsx`
  4 (its `start` script: `npx tsx src/index.ts`).
- Size: 31 routes under `/api` (assets 4, records 3, insights 5, goals 4, currencies 5, settings 2, backup 2, password 3,
  advice 1, heart 1, reset 1) on 17 paths, static files and a single-page fallback for every other path. No route has a
  schema.
- Candidates you looked at and why you did not use them (each checked for Fastify 4 at a commit with a lock file, the
  licence, and whether it runs offline in Docker):
  - ducktors/turborepo-remote-cache (MIT, about 1,500 stars): Fastify 4.12.0 until `d0be6edf33` (24 November 2024), where
    upstream did its own Fastify 5 upgrade. A clean candidate with a filesystem store, but 6 endpoints, and upstream's diff
    of the upgrade is public, which a port should not be able to copy. A good second application.
  - Tony133/fastify-api-boilerplate-jwt (MIT, about 600 stars): on Fastify 5 at its head; an older Fastify 4 commit is a
    boilerplate with one users resource.
  - kyantech/Palmr (Apache-2.0, about 2,400 stars): already on Fastify 5.
  - riccardoperra/codeimage (MIT, about 2,100 stars): signs in through Auth0 only, not offline.
  - delvedor/fastify-example (Apache-2.0, about 780 stars): Fastify 3, needs GitHub OAuth and Elasticsearch.
  - HospitalRun/hospitalrun-server (MIT, about 880 stars): Fastify 2 and CouchDB, unmaintained.
  None was built or ported.

What of Fastify 5 it reaches, and what it does not (file at the pin, under `server/src/`):

| Fastify 5 change | Here | Expected after the bump |
|---|---|---|
| plugins built for Fastify 4 refuse to load (`fastify-plugin` version check) | `register.ts` registers helmet, cookie, rate-limit, multipart (all `fastify: '4.x'`) and `index.ts` registers static (`'4.x'`); `fastify-xml-body-parser` 2.2.0 declares `'>=3.0.0'` | bump of `fastify` alone: the Fastify 5 side never serves the API (the first plugin fails with `FST_ERR_PLUGIN_VERSION_MISMATCH`) |
| helmet 6 to helmet 8 defaults (`@fastify/helmet` 10 to 13) | `register.ts`: `global: true, contentSecurityPolicy: false`, every other header at helmet's default | every response loses `Cross-Origin-Embedder-Policy: require-corp` (off by default since helmet 7) and `Strict-Transport-Security` goes from `max-age=15552000` to `max-age=31536000` (helmet 8) |
| `cookie` 0.5 to 2.0 (`@fastify/cookie` 8 to 11) | `password.ts`: `reply.setCookie('sessionId', id, { httpOnly, secure, sameSite: 'strict', path: '/', maxAge: 900 })`; `request.cookies.sessionId` in the auth hook | no difference expected in the `Set-Cookie` attributes; any one is a finding the port fixes |
| `useSemicolonDelimiter` false by default | `records.ts` and `insights.ts` read `size`, `page`, `startDate`, `endDate` from `request.query` | `?size=2;page=2` is page 1 of size 2 on Fastify 5, page 2 on Fastify 4: other rows |
| `DELETE` with `Content-Type: application/json` and an empty body is rejected | `assets.ts`, `records.ts`, `insights.ts`, `goals.ts` read the key to delete from the body; `assets.ts` destructures `request?.body` outside its `try` | Fastify 4 answers 500 (destructuring `undefined`, the handler's rejection), Fastify 5 answers 400 `FST_ERR_CTP_EMPTY_JSON_BODY` |
| `@fastify/static` 7 to 11 (`@fastify/send` 2 to 4) | `index.ts`: root `PUBLIC_DIR`, prefix `''`; the not-found handler sends `index.html` for paths outside `/api/` | no difference expected in compared headers (`cache-control`, `accept-ranges`, content type); any one is a finding |
| `@fastify/rate-limit` 8 to 11 | `register.ts`: 600 per minute, `ban: 10`, `hook: 'preHandler'` | not reached: one run sends fewer than 600 requests (below) |
| `@fastify/multipart` 7 to 10 | registered, no route reads a file | a multipart post to a JSON route: no difference expected |
| params object without a prototype | `customCurrency.ts` reads `request.params.id` only | none |
| removed methods (`TRACE`, `PROPFIND`, ...) | no route uses them | a `TRACE` or `PROPFIND` request: no difference expected (404 from the not-found handler on both) |
| full JSON schema required, `jsonShortHand` removed | no route has a schema | none |
| `reply.redirect(url, code)`, `reply.sent` read-only, `request.connection`, `reply.getResponseTime()`, `logger` takes no instance, `listen()` takes one options object, reference types in decorators | not used (`listen({ host, port })` and `logger: true` already have the Fastify 5 form) | none |
| `req.hostname` without the port, `req.host` | not used | none |

The rows marked "none" are not reached by this application: the pack's rules for them come from the Fastify migration guide and
the planted defects below only.

## Proof kind and setup

- Kind: api (`harness/contrib/pack-api.md`), the hosted workflow "API proof (hosted)" on GitHub-hosted ubuntu runners, with
  the SQLite tables of both sides compared after each run.
- Original: built from its pin by `rig/Dockerfile.old` from `server/` with its own `yarn.lock` (yarn 1.22.22,
  `--frozen-lockfile`, install scripts on: `sqlite3` fetches its prebuilt binary; devDependencies kept: the start script runs
  `tsx`), Node 22, started with `npx tsx src/index.ts` (upstream's `start` script). The image also gets the `sqlite3`
  command-line tool from Debian, so the judge can read the database; nothing in the checkout changes.
- Environment of both sides: `HOST=127.0.0.1`, a port per side, `TZ=UTC`, `ALLOW_PASSWORD=true` (the access password is
  on, so the session cookie and the auth hook are compared), `CAN_BE_RESET=true` (the reset endpoint answers), a fixed
  `PEPPER_SECRET`, `SQLITE_DB_PATH` on tmpfs, `PUBLIC_DIR` pointing at a small fixed folder the rig ships (`index.html`,
  `robots.txt`, `assets/app.js`): the original's `public/` is the client build, which is not in the repository. A reset
  starts a fresh container, so a fresh database and a fresh rate-limit counter.
- Seed: none. The database starts empty, as a first start does (`sequelize.sync()` creates the tables); the corpus creates
  everything it reads.
- The port: the same `server/` with `fastify` and the five `@fastify/*` plugins raised to their newest releases on 24
  December 2026 (fastify ^5.12.10, `@fastify/cookie` ^11.1.6, `@fastify/helmet` ^13.2.1, `@fastify/multipart` ^10.1.10,
  `@fastify/rate-limit` ^11.3.1, `@fastify/static` ^11.0.0), its `yarn.lock` resolved by yarn; every other dependency at the
  original's locked version. `fastify-xml-body-parser` stays at 2.2.0: it loads on Fastify 5. Built the same way.

## What will be compared

`fastify4-vs-fastify5.api.json`: about 100 requests written for this proof, in the order below, then the generated edge probes
(`maxPerRequest` 6), the access matrix (GET, anonymous) and the tables `assets`, `record`, `insights`, `goals`,
`custom_currencies`, `UserSettings`, `Passwords` (hash compared by bcrypt cost) and `Sessions` (count). The first request sets
the access password and captures the session cookie; every later request sends it, unless it tests access without it.

| Id | Requests | How they are reached | Why it matters |
|---|---|---|---|
| password | 9 | check before a password exists; set with no body, an empty password, a number; set it (cookie captured); check with and without the cookie; verify wrong, verify right (second cookie); set again with the cookie | `@fastify/cookie` serialisation (`Set-Cookie` attributes), the auth hook, body parsing errors |
| assets | 14 | create three assets (cash, a stock, a coin), a duplicate type, one without amount, one with a string amount; list; update the stock, update an unknown type; delete with a JSON body; delete with `Content-Type: application/json` and no body; delete with no content type; list after | the DELETE empty-body change, error texts of Sequelize through Fastify's error handler |
| records | 11 | list all; `size=2`; `size=2&page=2`; `size=2;page=2`; `size=abc`; `page=0`; edit a record (POST by captured id); delete one by id; delete with an empty JSON body; list after | the semicolon delimiter, pagination |
| insights | 13 | create (JSON), create with an XML body, create without a title; list; list with a date range, the same range with `;`; calendar without dates (400), calendar over a range; update; delete; delete with an empty JSON body | the semicolon delimiter, `fastify-xml-body-parser` on Fastify 5, the DELETE change |
| goals | 10 | create; without a name; a negative amount; a bad deadline; list; update the amount; update with a bad deadline; delete; delete with an empty JSON body; list after | validation answers, the DELETE change |
| currencies | 12 | list active, list all; create; a duplicate code; a system code; without a symbol; update by id; update an unknown id (404); update to a system code; delete; delete an unknown id; list after | path params (`:id`, no prototype on Fastify 5), 404s |
| settings | 5 | read (creates the row); change the theme and model; read again; a body that is not JSON; a number for `temperature` | singleton row, JSON parser errors |
| backup | 6 | export; import something that is not a backup; import a small valid backup; import the same file again (dedupe); import as multipart; export after | the 50 MiB route `bodyLimit`, multipart on a JSON route |
| advice | 3 | no settings (400), settings without a key (400), no prompt (400) | no outgoing call is ever made |
| access | 6 | without the cookie: assets, records, settings (401), `password/check` and `heart` (allowed); a garbage cookie | the auth hook's whitelist |
| http | 14 | `/api/heart`, an unknown `/api/` path (JSON 404), `/` (static `index.html`), `/robots.txt`, `/assets/app.js`, an unknown page (single-page fallback), `HEAD /api/heart`, `OPTIONS /api/heart`, `TRACE /api/heart`, `PROPFIND /`, a `text/plain` post, malformed JSON, an upper-case path, `//api/heart` | static headers, the not-found handler, removed methods, content-type parser errors |
| reset | 2 | `POST /api/reset`, then the asset list | the reset endpoint (on through `CAN_BE_RESET`) |

Every response carries the helmet headers, so every request also checks them.

A run sends at most about 450 requests per side (the corpus, at most 6 probes per endpoint plus the 405 and 415 probes, the
access matrix), under the limit of 600 per minute of `@fastify/rate-limit` in a fresh process.

## Pass criteria

- Every item of the report (requests, probes, access matrix, tables) passes at the project's default thresholds and
  normalisers: no waiver, no `mask`, `ignore` or extra normaliser in the config, `failOn: any`. A request the original
  answers is never dropped from the corpus to make the run pass.
- The noise floor (the original against its own second run) is 0; if it is not, the cause is fixed in the setup (order, clock,
  environment), never in a threshold.
- The port: the six packages above raised, everything else at the original's locked version, no new dependency; changes only
  where Fastify 5 or a plugin's new major needs them, each with a comment naming the change. No clean-up that Fastify 5 would
  allow.
- Planted defects, written now (below): each goes into a fresh copy of the finished port, one at a time, with
  `scripts/api-proof/mutants.mjs` on the hosted workflow ("API seeded defects"); each recorded as caught or missed with the
  reason; the unchanged control must have no finding. A miss is reported as a miss.
- The proof that counts is the hosted run on `main`. The application passes with every item; otherwise it is recorded as failed.

Scouts, after the rig and the corpus are committed and before any port file exists (never-merged branches, their results read
only after the port's first hosted run is dispatched, as in express4-to-express5):

- `fastify5/scout-aa`: the original in the port's place (A/A). Predicted: every item passes, noise 0.
- `fastify5/scout-bump`: the original with only `fastify` raised to ^5.12.10. Predicted: the Fastify 5 side never serves the
  API (the plugin version check).
- `fastify5/scout-bump-plugins`: the original with `fastify` and the five plugins raised as the port raises them, no code
  changed. Predicted: every response differs in `cross-origin-embedder-policy` and `strict-transport-security`, the
  semicolon requests return other rows, and the empty-body deletes answer 400 instead of 500.

Planted defects, fixed before the port (each a realistic Fastify 5 upgrade mistake; ids are the rule areas of the pack):

| Id | Defect | Fastify 5 change | Requests expected to show it |
|---|---|---|---|
| semicolon-delimiter-dropped | the port does not set `useSemicolonDelimiter: true` | semicolon delimiter default | records/size-2-semicolon, insights/range-semicolon |
| delete-empty-body-rejected | the port does not keep Fastify 4's answer to a JSON `DELETE` without a body | DELETE empty JSON body | assets/delete-empty-json, records/delete-empty-json, insights/delete-empty-json, goals/delete-empty-json |
| helmet-coep-dropped | helmet 8 keeps its default, without `Cross-Origin-Embedder-Policy` | helmet 7 default | every request |
| helmet-hsts-default | helmet 8's `Strict-Transport-Security` default (365 days) is kept | helmet 8 default | every request |
| params-has-own-property | `updateCustomCurrency` checks `request.params.hasOwnProperty('id')` before reading it (Fastify 4 code) | params without a prototype | currencies/update, currencies/update-unknown, currencies/update-to-system-code (500) |
| xml-parser-bumped | `fastify-xml-body-parser` raised to 3.0.0 with the rest ("bump everything Fastify") | none in Fastify; fast-xml-parser 4 to 5 under it | insights/create-xml (other parsed values), predicted caught |
| rate-limit-hook-default | the `hook: 'preHandler'` option of the rate limiter is dropped | none reached | none expected: the corpus stays under the limit, so the hook never decides an answer; a miss is predicted |

Not planted, because the result is not a difference the runner can score: a plugin left at its Fastify 4 major makes the
process fail at start (the runner records "the patched port does not start", an error, not a catch). The bump scout is the
evidence for that breaker. `reply.redirect`, `reply.sent`, `request.connection` and the logger instance have no place in this
application.

Rules for the port: written from this pack's files, the application's source, the Fastify "V5 Migration Guide"
(https://fastify.dev/docs/latest/Guides/Migration-Guide-V5/) and the release notes of each plugin major in between; each rule
names its page. The whole port is written before anything is compared; the numbers of the first complete hosted run are kept as
they are. Every place where the pack was wrong or silent is logged in `PORT-LOG.md`. No change to a comparator, a normaliser, the
corpus, the rig or this list after the port starts, except as a dated amendment below.

## Not compared

- The client (Vue single-page application) and its build: the static folder is a fixed stand-in for it.
- AI advice with a key: `/api/generate-advice` would call an outside API; only its validation answers are compared.
- Timing, logs, concurrency, the rate limiter's 429 and ban answers (the corpus stays under the limit), session expiry after
  15 minutes, the desktop build, Bun (the upstream image runs the compiled server with Bun; the proof runs the `start` script on
  Node 22), other Node versions.
- `x-ratelimit-*` headers: not behaviour headers in the comparator's list. Both majors send them on the routes the limiter
  covers, the static files and the not-found handler (no API route), and the same on both sides wherever the status is
  the same. They differ only where the status differs, as on the path-semicolon requests with `useSemicolonDelimiter`
  off (200 on Fastify 4, 404 on Fastify 5), and the status is compared (amendment 8).
- The nine timestamp values of the backup export masked by amendment 2 (Sequelize's SQLite shape), until amendment 7.
- `Connection` and `Keep-Alive` (amendments 6 and 8): after an error from a content-type parser Fastify 5 sends
  `Connection: close` where Fastify 4 kept the connection alive. Fastify 5.12.10 sets it for every parser error
  (`lib/content-type-parser.js`, line 241, "We must close the connection as the client may send more data"); 4.29.1 sends
  the error without it (`lib/contentTypeParser.js`, `done`). A difference no rule predicted; connection handling, not in
  the comparator's header list.
- A `DELETE` or `OPTIONS` with no body and a content type other than JSON (amendment 11): Fastify 4 skipped every parser
  for it, Fastify 5 runs the parser of that type, and the port restores only the JSON case (`request.02`). The corpus
  sends none.
- Table columns left out (amendment 6): row ids (SQLite autoincrement; the API answers that carry them are compared through
  captures, and an extra or missing row shows in the keys); `goals.achievedAt` reduced to achieved or not (it is the time the
  goal was reached, a clock value); `Sessions` by count only (random ids, expiry from the clock).
- Fastify 5 changes this application does not reach (table above): covered by the planted defects or by the documentation only.

## Amendments

<!-- Empty until the port starts. Each change after that: date, what changed, why. Never change a criterion to fit a result. -->
- 24 December 2026, 18:14Z, before any run and before any port file (only the pre-registration commit existed). (1) The replay
  client is `fetch`, which refuses to send `TRACE`, so the http group sends `MKCOL /api/heart` in its place (another of the
  methods Fastify 5 removed); the prediction is unchanged (404 from the not-found handler on both). It also sends
  `/api/heart?a=1;b=2`, a semicolon on a route that reads no query (no difference expected). (2) `@fastify/static` 11.0.0
  changed `dotfiles` to `'ignore'` (release notes of v11.0.0): files under a dot folder are no longer served. The stand-in
  `PUBLIC_DIR` now holds `.well-known/security.txt` and the http group requests it. Predicted: Fastify 4 serves the file, the
  bump with plugins answers the single-page fallback or a 404 in its place. Planted defect added with it:
  `static-dotfiles-ignored` (the port keeps `@fastify/static`'s new default), expected caught by http/dotfile. The corpus
  has 111 requests; every other request, criterion and defect is as written above. (3) Counting: as written, the groups
  have password 10 (the set with the cookie added), assets 14, records 11, insights 12 (one list request fewer), goals 11 (a
  second goal, deleted later), currencies 14 (an inactive currency, so the active and full lists differ), settings 5, backup
  6, advice 3, access 6, http 16, reset 3 (records after the reset); the table above is the plan they were written from.
- 24 December 2026, 18:47Z, after the three scouts and before any port file. **Order broken:** the section above says the scouts'
  results are read only after the port's first hosted run is dispatched; I read them before writing any port file, because
  the A/A run failed and the rig had to be fixed first. So the port is written knowing the bump scouts' differences. Every
  port change that answers one of the two differences no rule predicted (below) is marked in `PORT-LOG.md` as learned from
  a scout, not from a document.
  Results against the predictions:
  - `fastify5/scout-aa` ([run 51641921308](https://github.com/farisbasha/rewrite-anything/actions/runs/51641921308)):
    386 of 397 items pass, 0 findings, 11 candidates; verdict fail. Predicted all pass with noise 0: **missed**. 7 are noise:
    `GET /api/backup/export` (and its probes) returns the rows' `created`/`updated` as Sequelize writes them to SQLite
    (`2026-12-24 18:24:32.776 +00:00`), a shape the timestamp normaliser does not read (the space before the offset), so two
    runs of the same server differ. 4 are cascades from my corpus: `rec_last` was captured from `body.data[3].id` of a list
    of three records.
  - `fastify5/scout-bump` ([run 51641926718](https://github.com/farisbasha/rewrite-anything/actions/runs/51641926718)):
    the Fastify 5 side never starts, `FST_ERR_PLUGIN_VERSION_MISMATCH` (`@fastify/helmet - expected '4.x' fastify version,
    '5.12.10' is installed`). As predicted.
  - `fastify5/scout-bump-plugins` ([run 51641932029](https://github.com/farisbasha/rewrite-anything/actions/runs/51641932029)):
    3 high, 745 medium, 28 low. As predicted: `cross-origin-embedder-policy` and `strict-transport-security` differ on every
    response (718 findings), the empty-body JSON deletes answer 400 instead of 500 (assets, goals, insights; records shows
    it as an error-shape finding because its handler already answered 400), and the dotfile is no longer served (404 page in
    place of the text file, amendment 1). **Missed:** the semicolon requests return the same rows on both sides. Fastify
    4.29.1 passes `useSemicolonDelimiter` (default true, `lib/configValidator.js`) to find-my-way 8, which uses it to end
    the *path* at `;` (`lib/url-sanitizer.js`: `/foo;jsessionid=1` routes as `/foo` with the query `jsessionid=1`); it never
    split pairs inside a query string, so `?size=2;page=2` was one key on Fastify 4 too. My rule `request.01` said
    otherwise; it is rewritten from those two files. **Not predicted:** a malformed JSON body answers 400 on both, with a
    new `code` (`FST_ERR_CTP_INVALID_JSON_BODY`) and message on Fastify 5 (error-shape), and the 415 answers' wording
    changed (error-text, low).
  Changes, all before any port file: (1) the corpus sends `GET /api/records;size=2&page=2` (records) and
  `GET /api/heart;a=1` (http); predicted: Fastify 4 answers them as `/api/records?size=2&page=2` and `/api/heart`, Fastify
  5 with the not-found handler; the planted defect `semicolon-delimiter-dropped` is expected caught by these two requests
  in place of records/size-2-semicolon and insights/range-semicolon, which stay in the corpus and are predicted to pass.
  (2) `rec_last` is captured from `body.data[2].id`. (3) The reset group ends with one asset created after the reset and
  listed, so the `assets` and `records` tables are compared with a row in them (the A/A run compared them empty).
  (4) Pass criterion "no `mask`" is changed for nine paths only, the timestamp columns of the export:
  `data.{assets,insights,goals}[].{created,updated}`, `data.records[].created`, `data.customCurrencies[].{createdAt,updatedAt}`.
  Not a threshold: the noise comes from a shape the normaliser misses, the judge is not mine to change here (reported to
  the maintainer with the run), and freezing the clock in both containers would make every list ordered by `created` a tie.
  Those nine values are not compared (added to "Not compared"); the export's other fields are. If the normaliser learns
  the shape, the mask goes. The corpus has 115 requests: records 12, http 17, reset 5, the other groups as in amendment 1.
  New predictions for the re-run scouts: A/A every item passes, noise 0; bump-plugins as above, plus the two path-semicolon
  requests differ in status (200 on Fastify 4, 404 on Fastify 5).
- 24 December 2026, 19:10Z, with the port written and before its first run (moved here from the port's pull request, whose
  commit at 19:10Z carried it). (1) Correction of the defect table: `fastify-xml-body-parser` 3.0.0 depends on
  `@nodable/flexible-xml-parser` 1, not on fast-xml-parser 5 (its published `package.json`). The defect `xml-parser-bumped`
  is unchanged in intent (the plugin raised with the rest) and still predicted caught by insights/create-xml. A planted
  defect edits one file, so it replaces the plugin's block in `yarn.lock` with the 3.0.0 resolution and its dependency tree
  from the registry. (2) The port answers the two differences that only the scout showed (malformed JSON, 415 wording) with
  rules `request.07` and `request.08`, written from the Fastify source and marked in `PORT-LOG.md` as learned from a scout.
  No new planted defect for them. Every criterion is as written. (Added 25 December, 04:08Z:) the patches of every planted
  defect (`rig/mutants.json`) came with the port commit, after the scouts were read.
- 24 December 2026, 19:55Z, after the first planted-defect run (written 25 December, 04:08Z). `xml-parser-bumped` **was not run**:
  the patched port did not build ([run 51650318970](https://github.com/farisbasha/rewrite-anything/actions/runs/51650318970)).
  yarn checks each lock entry against its range in `package.json` ("Lockfile has incorrect entry for
  fastify-xml-body-parser@^2.2.0", then "Your lockfile needs to be updated"), so a version bump has to change `package.json`
  and `yarn.lock` together, and a planted defect patches one file (`scripts/api-proof/mutants.mjs`, one `file` per
  defect). The scout run that showed the error:
  [51656074933](https://github.com/farisbasha/rewrite-anything/actions/runs/51656074933).
  The defect is removed from `rig/mutants.json` and stays counted among the 8: it is reported as not run, never as caught or
  missed. Widening the patch format is a change to the judge's scripts, not made here.
- 24 December 2026, 20:08Z to 20:13Z (the corpus changes); the text written 25 December, 04:08Z, after the runs it cites,
  so its prediction was written after the result. From the review of this pull request. The corpus:
  (1) every request carries the session cookie in its own `Cookie` header instead of the config's global `headers`. The
  access matrix removes a request's own credentials, but the replay adds global headers back (#1172), so its anonymous
  requests carried the cookie and every anonymous cell answered 200. A workaround for #1172. The corpus requests carry the
  same headers as before; the access matrix's anonymous cells now drop the cookie, and the generated probes changed
  (amendment 8). (2) http/108 sends `/api//heart`; `//api/heart` was read
  as a protocol-relative URL by `fetch`, so both sides answered with a DNS error (status 0) and the request tested
  nothing. (3) The `UserSettings` table also compares
  `exchangeRateApiKey`, `bitcoinApiKey`, `apiKey` and `baseURL` (empty on both unless set). (4) A last request,
  password/116, sets the password with `X-Forwarded-Proto: https`, so the `Secure` cookie path is compared (`isRequestSecure`
  in `password.ts`); last, so no earlier id moves. (It answered 401 on both sides: corrected in amendment 8.) The corpus
  has 116 requests. Predicted: the A/A run passes with noise 0; the access matrix shows 401 for the anonymous calls on
  both sides. A/A on this corpus:
  [run 51659364138](https://github.com/farisbasha/rewrite-anything/actions/runs/51659364138), 455/455, noise 0.
  The corrected http/108 showed a difference no rule predicted: `GET /api//heart` answers 404 on Fastify 4 and 403
  `FST_STATIC_FORBIDDEN_PATH` on Fastify 5. The port's proof on this corpus failed on it
  ([run 51659376328](https://github.com/farisbasha/rewrite-anything/actions/runs/51659376328), 449/455: the request, four
  of its probes and its access-matrix cell); `plugins.08` is the fix after that failure.
  `@fastify/static` 11 refuses a non-canonical path (`//`, `.` segments) before it looks for a file (`index.js` of 11.0.0,
  `isNonCanonicalPathname`); version 7 found no file and the not-found handler answered. The port answers it with rule
  `plugins.08`, learned from that run and checked in the source.
- 25 December 2026, 04:08Z, corrections from the review of this pull request; no criterion changes. (1) Line 4 says two scout
  runs; there were three (A/A, the bump, the bump with plugins). (2) The opening paragraph and the `useSemicolonDelimiter` row
  of the table say `?size=2;page=2` reads two keys on Fastify 4: wrong, corrected in amendment 2 (the option ends the path
  at `;`). (3) The table's prediction for `PROPFIND /` (a 404) is wrong in its reason: `/` is not under `/api/`, so both
  sides answer with the single-page fallback, 200; the same on both, as predicted. (4) The proof that counts runs on `main`
  only after #1162 merges and the mask of amendment 2 is removed, with a new A/A run; the mask also hides the `created`
  value `2026-11-30T08:00:00.000Z` that backup/81 imports. Until then no run of this pair is the proof. (5) Scoring of the
  planted defects, both ways: against the predictions written before the scouts, `semicolon-delimiter-dropped` would have
  been missed (records/size-2-semicolon and insights/range-semicolon do not show it, amendment 2), so the score against the
  first predictions counts it as missed; against the predictions after amendment 2 it is expected caught by the two
  path-semicolon requests added after the scouts. Both scores are reported in `DEFECTS.md`. (6) "Not compared" gained the
  `Connection` header, the `x-ratelimit-*` headers and the table columns left out, each with its reason.
- 25 December 2026, 04:33Z, after #1162 merged (6d672a70) and before any run on it. **The rerun plan.** The timestamp normaliser
  now reads Sequelize's SQLite shape, so the mask of amendment 2 on the nine export paths is removed (config and
  generator), in a commit after this one; nothing else in the corpus, rig or port changes. Then, in this order, three
  hosted runs on the port's branch: (1) an A/A run with the original in the port's place, predicted to pass with noise 0
  and the export timestamps compared (backup/81's imported `created` value `2026-11-30T08:00:00.000Z` compared as it is,
  the clock values as timestamps); (2) the port's proof, predicted to pass with noise 0 and no finding; (3) the planted
  defects, predicted as in the table and amendments 1, 2 and 4: of the 8, `semicolon-delimiter-dropped`,
  `delete-empty-body-rejected`, `helmet-coep-dropped`, `helmet-hsts-default`, `params-has-own-property` and
  `static-dotfiles-ignored` caught, `rate-limit-hook-default` missed, `xml-parser-bumped` not run; scored against all 8
  both ways (`DEFECTS.md`). If a run fails, the failure is reported as it is and the cause goes in a later amendment
  before any change. These runs replace the earlier ones (port proof 51661212730, A/A 51659364138, defects 51661224925,
  all with the mask) as the runs this pull request reports; the proof that counts is still the one from `main`.
- 25 December 2026, 04:49Z (first written 04:50Z, corrected in amendment 10), from round 2 of the review of this pull
  request, after the runs of amendment 7 finished and before any run on this. (1) password/116 answered 401 on both
  sides in every run: it sent an empty `Cookie`, and setting a password that exists needs a session (`password.ts` of
  the pinned commit, line 64), so the `Secure` path was never compared. It now sends `Cookie: sessionId={{sid}}` with
  `X-Forwarded-Proto: https`; `isRequestSecure` reads that header (line 15). (2) Moving the cookie into each request
  (amendment 5) changed the generated probes: an endpoint whose request carries the auth header now gets three auth
  probes first, and they took the cap of 6 per endpoint from other kinds. From the first port run on 115 requests with
  the global cookie ([51650313903](https://github.com/farisbasha/rewrite-anything/actions/runs/51650313903), 415/415)
  to the port's proof of amendment 7
  ([51725375189](https://github.com/farisbasha/rewrite-anything/actions/runs/51725375189), 455/455), probe counts by
  kind: `auth-missing` 4 to 46, `auth-garbage` 4 to 47, `auth-wrong-scheme` 4 to 47, `body-wrong-content-type` 17 to
  0, `body-no-content-type` 17 to 0, `field-missing` 10 to 0, `field-null` 7 to 0, `pagination` 101 to 63; the others
  unchanged (`body-empty-object`, `body-null` and `body-bad-json` 18 each, `method-unsupported` 32,
  `media-type-unsupported` 18, `unknown-id` 2, `unknown-route` 1). `auth-wrong-scheme` on a cookie repeats the request
  as it was (`src/modes/api/corpus/probes.ts` replaces a leading scheme word, and a cookie has none; #1189). The
  config now sets `probes.kinds` to the default kinds without `auth-wrong-scheme`, and `maxPerRequest` to 8: an
  endpoint gets its two auth probes and then the same drafts, in the same order, that it had before amendment 5, plus
  up to two more where it already had auth probes then. (3) Correction to the defect table's reason for
  `rate-limit-hook-default`: the limiter answers only on the static files and the not-found handler (the
  `x-ratelimit-*` headers appear on no API route in the exchanges of run 51725375189), so dropping the hook changes no
  answer the corpus reaches; still predicted missed. (4) The runs of amendment 7 count for information only: A/A
  [51725371522](https://github.com/farisbasha/rewrite-anything/actions/runs/51725371522) 455/455, noise 0; the port's
  proof [51725375189](https://github.com/farisbasha/rewrite-anything/actions/runs/51725375189) MATCH 455/455, noise 0;
  planted defects [51725378588](https://github.com/farisbasha/rewrite-anything/actions/runs/51725378588), 6 caught, 1
  expected miss, 1 not run, of 8, all as predicted. **The rerun plan**, with the corpus of this amendment, in this
  order, hosted on the port's branch: (a) A/A with the original in the port's place: passes with noise 0; password/116
  answers 200 on both sides with a `Set-Cookie` that carries `Secure`; `auth-wrong-scheme` 0; every other kind at
  least its count in 51650313903 (`body-wrong-content-type` and `body-no-content-type` 17 or more, `field-missing` 10
  or more, `field-null` 7 or more, `pagination` 101 or more). (b) The port's proof: passes, no finding, noise 0 (the
  restored 415 and malformed-body probes are the cases `request.07` and `request.08` answer). (c) The planted defects,
  as amendment 7 predicts them, scored against all 8 both ways. A failure is reported as it is, its cause in a later
  amendment before any change.
- 25 December 2026, 04:57Z (first written 04:58Z, corrected in amendment 10), the results of the rerun plan of
  amendment 8, hosted on the port's branch; every prediction held. (a) A/A, the original in the port's place: [run
  51727219269](https://github.com/farisbasha/rewrite-anything/actions/runs/51727219269) (head 1c818e3a), 504/504 items
  pass, noise 0; password/116 answers 200 on both sides with `Set-Cookie: sessionId=...; HttpOnly; Secure;
  SameSite=strict; Path=/; Max-Age=900`. Probes by kind: `auth-missing` 46, `auth-garbage` 47, `auth-wrong-scheme` 0,
  `body-empty-object`, `body-null` and `body-bad-json` 18 each, `body-wrong-content-type` 18, `body-no-content-type`
  18, `field-missing` 10, `field-null` 8, `pagination` 105, `unknown-id` 2, `method-unsupported` 32,
  `media-type-unsupported` 18, `unknown-route` 1: 359 probes, every non-auth kind at least its count in 51650313903.
  (b) The port's proof: [run 51727223161](https://github.com/farisbasha/rewrite-anything/actions/runs/51727223161)
  (head 59d1d5ef), MATCH 504/504, 0 findings, noise 0, the same probes; password/116 200 on both sides, no difference
  in its cookie. Its report and board are in `results/`. (c) Planted defects: [run
  51727226852](https://github.com/farisbasha/rewrite-anything/actions/runs/51727226852) (head 59d1d5ef), the control
  clean; 6 caught, 1 expected miss (`rate-limit-hook-default`), 1 not run (`xml-parser-bumped`), of 8 pre-registered;
  5 of 8 against the predictions made before the scouts. These are branch runs; the proof that counts is the hosted
  run on `main`. No criterion changes.
- 25 December 2026, 05:22Z, corrections from round 3 of the review of this pull request; no criterion, corpus or run
  changes. (1) Amendment 8 was committed at 04:49Z and amendment 9 at 04:57Z; their headings said 04:50Z and 04:58Z and
  now give both. (2) Edits made at 04:49Z with amendment 8 and not marked there as later text: in "Not compared", the
  `x-ratelimit-*` bullet was rewritten (the limiter's routes, the same headers wherever the status is the same) and merged
  with its duplicate, and the `Connection` bullet was rewritten with its cause in the Fastify source in place of "the
  cause was not traced"; in amendment 5, the sentences "It answered 401 on both sides: corrected in amendment 8", "the
  generated probes changed (amendment 8)" and the one citing run 51659376328 as 449/455 were added. (3) Amendment 5's
  sentence on what the requests send is reworded now: the corpus requests carry the same headers as before; the access
  matrix's anonymous cells now drop the cookie, and the generated probes changed (amendment 8).
- 25 December 2026, 05:58Z, from the review of the port's pull request (#1190), before the port change it asks for and
  before any run on this corpus. (1) A JSON body with a `__proto__` key, or a `constructor` with a `prototype`:
  Fastify 4 answers 400 with secure-json-parse's message "Object contains forbidden prototype property" and no `code`
  (`getDefaultJsonParser` in `lib/contentTypeParser.js` of 4.29.1 runs secure-json-parse with both actions 'error' and
  sets `statusCode = 400` on its error). The port as reviewed answers `FST_ERR_CTP_INVALID_JSON_BODY`: its pre-check
  lets the body through `JSON.parse`, then Fastify 5's own parser refuses it and wraps the error. No request covered
  it. A last request, http/117, sends `POST /api/assets` with a raw JSON body that has `"__proto__": {"admin": true}`,
  so the key reaches the server as written. Predicted: on the port as reviewed, a finding on http/117 (the `code` and
  the message); after the change, which is written after this commit, 400 on both sides with that message and no
  `code`, and no asset created. The change: the port's JSON parser runs secure-json-parse itself with `protoAction`
  and `constructorAction` 'error', as Fastify 4's did, sets `statusCode = 400` and passes its own error on; an empty
  body still goes to Fastify's parser (`FST_ERR_CTP_EMPTY_JSON_BODY` on both majors). `secure-json-parse` is declared
  in the port's `package.json` with the range its lock already resolves (`^4.0.0`, locked at 4.1.1, the copy Fastify 5
  uses); versions 2.7.0 (under the original) and 4.1.1 throw the same message for both keys and both drop a leading
  byte order mark (their `index.js`). (2) Disclosed, not changed: a `DELETE` or `OPTIONS` with no body and a content
  type other than JSON. Fastify 4 skipped every parser for it (`lib/handleRequest.js` of 4.29.1); Fastify 5 runs the
  parser of that type (`lib/handle-request.js` of 5.12.10); the port restores only the JSON case (`request.02`). The
  corpus sends none; added to "Not compared". (3) The rerun plan, on the port's branch with this corpus (117
  requests), after the change: A/A with the original in the port's place, predicted to pass with noise 0 and http/117
  answering 400 on both sides; the port's proof, predicted to pass with no finding and noise 0; the planted defects,
  predicted as in amendment 7 and scored against all 8 both ways. Before the change, one run of the port's proof on
  the port as reviewed shows the predicted finding. A failure is reported as it is, its cause in a later amendment
  before any change.
- 25 December 2026, 06:12Z, the results of amendment 11, hosted; every prediction held. Before the change, the port's
  proof on the port as reviewed ([run
  51735851774](https://github.com/farisbasha/rewrite-anything/actions/runs/51735851774), head a8e63d8c): 504/505, one
  finding, "POST /api/assets: error body shape differs (status 400)", on http/117. After the change (head c7478d78):
  A/A with the original in the port's place, [run
  51736611191](https://github.com/farisbasha/rewrite-anything/actions/runs/51736611191) (head 91a31a78), 505/505,
  noise 0; the port's proof, [run
  51736615306](https://github.com/farisbasha/rewrite-anything/actions/runs/51736615306), MATCH 505/505, 0 findings,
  noise 0, http/117 answering 400 on both sides with `{"statusCode":400,"error":"Bad Request","message":"Object
  contains forbidden prototype property"}` and the assets table holding the one asset created after the reset on both
  sides; its report and board replace the earlier ones in `results/`. Planted defects, [run
  51736618887](https://github.com/farisbasha/rewrite-anything/actions/runs/51736618887): the control clean; 6 caught,
  1 expected miss (`rate-limit-hook-default`), 1 not run (`xml-parser-bumped`), of 8 pre-registered; 5 of 8 against
  the predictions made before the scouts. These are branch runs; the proof that counts is the hosted run on `main`. No
  criterion changes.
