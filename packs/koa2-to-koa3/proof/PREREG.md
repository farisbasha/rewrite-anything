# Pre-registration: koa2-to-koa3

Written 25 December 2026, committed at 08:45Z, **before any line of the port exists, before the rig and the corpus of
this proof are committed, and before any scout run**. It is committed on its own; the rig, the corpus and the pack's rules
come in later commits, then two scout runs (below). From this commit on, nothing above "Amendments" changes. Every later
change to the corpus, the probes, the access matrix, the tables, the rig or the seed is a dated amendment (UTC, the time the
text was written), committed before the runs it affects, with its predictions. A run made before an amendment is kept as
information only. Cards: `harness/contrib/pack/1-original.md`, `harness/contrib/pack/2-prereg.md`,
`harness/contrib/pack-api.md`.

Why this pair: Koa 3.0.0 (28 April 2025) is the first major since 2017, and the upgrade looks like a one-line bump. The
migration guide (`docs/migration-v2-to-v3.md` in koajs/koa at v3.3.1) lists Node 18, generator middleware removed,
`ctx.throw` through http-errors 2, `redirect('back')` replaced by `ctx.back()`, `ctx.origin` read from the `Origin`
header, and `querystring` replaced by `URLSearchParams`. It does not list the changes an application answers differently
with and that nothing fails on at start. The redirect body lost its link (3.0.0 release notes). The type of `.js` files
changed through `mime-types` 3 (3.0.1 replaced `cache-content-type` with `mime-types`). And the cookie reader moved from
`cookies` 0.8 to 0.9. The port changes only what Koa 3 needs and keeps Koa 2's answers.

## Application

- Repository: https://github.com/embbnux/kails
- Commit: 4c2eb575226b546c15023c4a682582824c853da9 (14 March 2026, the head of `master` on 25 December 2026)
- Licence: MIT, `LICENSE.txt` at that commit ("Copyright (c) Embbnux Ji and other contributors").
- What it is and who uses it: Kails, a blog built on Koa in the shape of a Rails application: articles in Markdown with
  an editor, sign-in with a session cookie, password change, a Hacker News reader, server-side React for the article list,
  Pug views, Sequelize on PostgreSQL. 508 stars and 64 forks on 25 December 2026. It ships a Dockerfile and a CI
  workflow; upstream keeps its dependencies current.
- Stack (from `yarn.lock`): Koa 2.14.1, `@koa/router` 10.0.0, `koa-session` 5.13.1 (cookie store, signed),
  `koa-csrf` 3.0.8 (`csrf` 3.1.0), `koa-bodyparser` 4.3.0, `koa-static` 5.0.0 (`koa-send` 5.0.1), `koa-views` 6.3.1 with
  Pug 3, `koa-methodoverride` 2.0.0, `koa-flash-message` 0.1.4, `koa-logger` 3.2.1, Sequelize 6 with `pg` 8, `bcrypt` 5,
  `redis` 4, React 16. The server is compiled with Babel (`yarn build`), the client with webpack 5 (`yarn assets_compile`).
- Size: 14 routes on 12 paths (`app/routes/*.js`): home and about (2), articles (5: new, show, update, edit, create),
  users (4: sign-in form, sign-in, logout, index), passwords (2), news (1), plus `GET /` for the list and the static files
  of `public/` (`favicon.png`, `404.html`, `500.html`, the webpack bundles and their manifest under `assets/`).
- The wanted entry and the sample were chosen in #1159. Candidates you looked at are listed there. None was built or ported.

What of Koa 3 it reaches, and what it does not. Files at the pin, under `app/`. Koa source at 2.14.1 (the original's lock)
and at v3.3.1 (npm `latest` on 25 December 2026, published 17 December 2026):

| Koa 3 change | Here | Expected after the bump |
|---|---|---|
| `ctx.redirect` body without the link (3.0.0; `lib/response.js`: 2.14.1 line 273 `Redirecting to <a href="${url}">${url}</a>.`, v3.3.1 line 381 `Redirecting to ${url}.`) | 13 `ctx.redirect` calls in `controllers/articles.js`, `users.js`, `passwords.js`: the login checks, an unknown or foreign article, sign-in, logout, create, update, password change | every redirect answered through the HTML branch (the request accepts `text/html`, `*/*`, or sends no `Accept`) has another body; the text branch (`Accept: text/plain` or `application/json`) is the same on both |
| `.js` type through `mime-types` 3 (3.0.1 "replace cache-content-type with mime-types directly"; `mime-types` 3.0.0 "resolve extension conflicts with mime-score"; `mime-db` 1.54.0 lists `js` under `text/javascript` (source iana, score 940.85) and `application/javascript` (source apache, 921.78), `mime-db` 1.52.0 only under `application/javascript`) | `koa-static`/`koa-send` set `ctx.type` from the file's extension; the layout loads `application_bundle-<hash>.js`, the home page `articles_bundle-<hash>.js` | the JS bundles answer `text/javascript; charset=utf-8` in place of `application/javascript; charset=utf-8` (a content-type finding). Every other extension served here keeps its type (`css`, `png`, `json`, `html`, `svg`, `woff`, `woff2`, `eot`, `ttf`; computed from `mime-db` 1.52.0 under the old rule and 1.54.0 under mime-score) |
| `ctx.query` from `URLSearchParams` (`lib/request.js`: 2.14.1 `qs.parse(str)` on Node's `querystring`, whose default stops after 1000 pairs (Node 22 `lib/querystring.js`, `let pairs = 1000`); v3.3.1 `lib/search-params.js`, no limit) | `controllers/home.js` reads `ctx.query.page`; `koa-csrf` 3.0.8 reads `ctx.query._csrf` (`disableQuery: false` in `app/index.js`) | with more than 1000 pairs before `page` or `_csrf`, Koa 2 never sees them and Koa 3 does: the home page shows page 1 on Koa 2 and page 2 (empty) on Koa 3, and a sign-in whose token is only in the query answers 403 on Koa 2 and 302 on Koa 3. Under 1000 pairs, no difference (repeated keys give an array on both, `+` is a space on both) |
| `cookies` 0.8.0 to 0.9.2 (Koa 3.3.1 depends on `~0.9.2`; 0.9.0 "Remove quotes from returned quoted cookie value", v0.9.2 `index.js` line 115) | `koa-session` reads the signed cookie `kails.sid` through `ctx.cookies.get(key, { signed: true })`; the signature covers the value without quotes | a session cookie sent in quotes is a bad signature on Koa 2 (signed out, and a `Set-Cookie` that deletes `kails.sid.sig`) and a good one on Koa 3 (signed in). `Set-Cookie` attributes do not change: the same `toHeader` order, and `priority`/`partitioned` are never set |
| http-errors 1.8 to 2 (`ctx.throw(status, error, properties)`) | `koa-csrf` calls `ctx.throw(403, 'Invalid CSRF token')`, `middlewares/index.js` calls `ctx.throw(404)`; `koa-send` calls `ctx.throw(400, 'failed to decode')` | none: a string message is still a message, and kails renders the status only (`views/error/error.pug`) |
| default error handler: no ENOENT to 404, `err.headers` cannot set `Content-Type`/`Content-Length` (`lib/context.js`) | errors raised before `catchError` reach it: `koa-bodyparser` (malformed JSON, a form over 56 kB) and `koa-static` (a path that does not decode). `koa-send` turns ENOENT into its own 404 | none |
| `type-is` 1.6 to 2.0 under `ctx.request.is` | `koa-bodyparser` picks JSON or form with `ctx.request.is` | none for the content types the corpus sends (JSON, form, `text/plain`, none). The two parsers (`media-typer` 0.3 against `content-type` 1.0.5 with `media-typer` 1) differ only on unusual values the corpus does not send |
| `redirect('back')` removed, `ctx.back()` | not used (all 13 redirects take a fixed path) | none |
| `ctx.origin` reads the `Origin` header | not used by kails, `koa-csrf` 3.0.8 or `koa-session` 5.13.1 | none |
| generator middleware no longer supported | none at the pin: every middleware in `app/index.js` and its package (`koa-session`, `koa-logger`, `koa-views`, `koa-bodyparser`, `koa-static`, `koa-send`, `@koa/router`, `koa-methodoverride`, `koa-csrf`, `koa-flash-message`) is a plain or async function | none |
| `ctx.body = null` sends `Content-Length: 0`; Blob, ReadableStream and Response bodies; AsyncLocalStorage | kails never sets a null body or uses the others | none |
| `ctx.hostname`, `host`, `protocol` fixes (3.1.2 Host header, 3.3.0 `X-Forwarded-Proto` in lower case, IPv6 hosts) | `app.proxy` is off and kails reads none of them | none |
| Node 18 or newer | both sides run Node 22 (below) | none |

Fixes that landed after 2.14.1 in both lines (2.16.x and 3.x, such as the same-origin check of `redirect('back')` and the
Host header fix) count as part of this upgrade: the original is locked at 2.14.1, so they are in the jump. None of them is
reached here. The rows marked "none" have rules from the migration guide and the Koa source, and planted defects where a
request can show them.

Rate limiting: kails has none. No rate-limit package is in `package.json` at the pin, and `app/index.js` registers none.
The corpus size is not bounded by a limiter, and no request is predicted to see a 429.

## Proof kind and setup

- Kind: api (`harness/contrib/pack-api.md`), the hosted workflow "API proof (hosted)" on GitHub-hosted ubuntu runners, with
  the PostgreSQL tables of both sides compared after each run.
- Original: built from its pin by `rig/Dockerfile.old` with its own `yarn.lock` (yarn 1.22.22, `--frozen-lockfile`,
  devDependencies kept: the server is compiled with Babel and the client with webpack, as upstream's Dockerfile does),
  Node 22 (Koa 3 needs Node 18; upstream's image is Node 14). Started as `npx sequelize db:migrate && node build/index.js`:
  one process in place of upstream's pm2 cluster of two. Nothing in the checkout changes.
- Rig (`rig/rig.sh`, from the runnability smoke below): one Docker network per side, with its own PostgreSQL 16 on tmpfs
  (`fsync=off`), reached by host name on 5432. Only the application's port is published. A reset removes the application
  container and the database, creates the network only when it is missing, and starts both again: a fresh database and
  fresh migrations. Environment of both sides: `TZ=UTC`, `NODE_ENV=production`, a port per side, a fixed
  `SECRET_KEY_BASE` (the cookie signing key), `SERVE_STATIC_PRO=true` (Koa serves `public/`), `ASSET_HOST_PRO` empty.
  No Redis runs. kails passes its URL to `createClient` in a form `redis` 4 ignores, so it dials 127.0.0.1:6379 in its own
  container and finds nothing. Its cache middleware stays off on both sides, as it is written to do without Redis.
- Seed (`rig/seed.js`, run with the side's own image after the migrations, through its own `bcrypt` and `pg`): users Ada
  Writer (1, `ada@example.com`) and Ben Reader (2, `ben@example.com`), both with the password `password1`, and two articles
  by Ada dated 2026-12-01T10:00:00Z. The digest is made with a fixed bcrypt salt (`$2b$10$rwakailsseedsalt012345`, cost
  10), so both sides and every run store the same seed rows. The salt lives in the seed only. kails's own code (the
  `beforeCreate`/`beforeUpdate` hooks of `models/user.js`) still makes a random salt for every password it writes.
- CSRF tokens are captured in the corpus, never patched in kails. Every page carries a fresh token
  (`meta(name="csrf-token" content=csrf)` in `views/layout/layout.pug`; the forms' `_csrf` field holds the same value).
  So every corpus request that answers a page captures it with `match:name="csrf-token" content="([^"]+)"` (forms also
  with `match:name="_csrf" value="([^"]+)"`). The captured value is what later posts send, and the captured-value
  normaliser removes it from that page on its own side.
- The session cookie goes in each request's own `Cookie` header (`kails.sid={{sid}}; kails.sid.sig={{sig}}`, captured
  from `cookie.kails.sid` and `cookie.kails.sid.sig`), never in the config's global `headers`. This is the #1172
  workaround from fastify4-to-fastify5: the anonymous cells of the access matrix then drop it. The cookie is captured again
  after every request that changes the session (sign-in, logout, a flash message), so the next request carries the
  current one.
- A request that needs a session sends one, and every corpus request carries `expectStatus`. A request that misses its
  code path then fails loudly instead of passing on two equal error pages. CSRF runs before the login checks
  (`app/index.js`), so an anonymous post that tests a login check sends its own anonymous session and that session's token.
- The port: the same tree with `koa` raised to ^3.3.1 in `package.json` and its `yarn.lock` resolved by yarn. Every other
  dependency stays at the original's locked version (none of the middleware declares a Koa peer range). Built the same way.
- Runnability smoke, disclosed: before this pre-registration, the never-merged branch `koa3/smoke-kails` ran the
  original on both sides with 11 requests and no probes
  ([run 51659088101](https://github.com/farisbasha/rewrite-anything/actions/runs/51659088101), 19/19 items, noise 0/11),
  to check that kails builds, migrates, seeds and serves on a hosted runner. No Koa 3 code ran in it. Its rig and seed are
  the starting point of this proof's.

## What will be compared

`koa2-vs-koa3.api.json`: about 67 requests written for this proof, in the order below, then the generated edge probes, the
access matrix (GET, anonymous) and the tables `users` (name, email, `password_digest` compared by bcrypt cost) and
`articles` (title, description, content, author). Pages that list articles are requested only before the corpus creates
one (see "Not compared").

| Id | Requests | How they are reached | Why it matters |
|---|---|---|---|
| home | 8 | anonymous: `/`, `?page=2` (empty), `?page=abc`, `?page=0`, `?page=2&page=3`, `?page=2` after 1000 filler pairs, `Accept: application/json`, `HEAD /` | the query parser and its pair limit, server-rendered React, HEAD |
| about | 1 | `/about` | the README through markdown-it in a Pug view |
| articles-anon | 7 | `/articles/1`, `/articles/2`, `/articles/999` (redirect), `/articles/abc` (an error page); `/articles/new` anonymous with `Accept: text/html`, `text/plain`, `application/json` | the redirect body in each branch, the error page |
| http | 12 | `/favicon.png`; the application, articles and CSS bundles (paths captured from the pages, they carry a content hash); `/assets/kails_manifest.json`; `/404.html`; an unknown page (404); `OPTIONS /articles/1`; `DELETE /articles/1` without a token (403); malformed JSON to `/users/sign_in` (400 from Koa's error handler); `/%E0%A4%A` (400 from `koa-send`); a form over 56 kB (413) | static types, the router's methods, errors before `catchError` |
| sign-in | 12 | the form (session and token captured); post without a token (403); with a wrong token (403); without a password (the form again); a wrong password (form, warning); the token only in the query (302); the token only in the query after 1000 filler pairs; a JSON body (302); the right password (302, session captured); the form while signed in (302); `/` signed in (the flash notice, the user's name) | CSRF from body, query and JSON, flash messages, the query limit |
| users | 4 | `/users` signed out and signed in (`ctx.session.userId` in a text body); logout signed out (302) and signed in (302, flash) | text bodies, logout |
| access | 5 | `/articles/new` with a garbage session cookie, with `kails.sid` and no signature, with `kails.sid` in quotes; `/users` with `kails.sid` in quotes; `/passwords/edit` with a garbage cookie | the cookie reader's quote handling, signature checks |
| articles | 12 | as Ada: the form; create without a title (form, `params error`); a title over 100 characters (form, Sequelize's message); create (302, id captured from `Location`); show it signed out, then as Ada (flash, relative time); edit it; update by `_method=put` (302); update by a real `PUT` (302); update without a description (form); as Ben: edit Ada's article (redirect); `PUT /articles/999` (redirect) | `koa-methodoverride`, the owner check, validation messages |
| passwords | 6 | signed out: edit (302); as Ben: edit (200); a wrong old password (302, warning); a confirmation that does not match (302, warning); a good change (302); sign in with the new password (302) | the password flow, the digest written by kails's hook |

Probes: `probes.kinds` = `auth-missing`, `auth-garbage`, `body-empty-object`, `body-null`, `body-bad-json`,
`body-wrong-content-type`, `body-no-content-type`, `unknown-id`, `method-unsupported`, `media-type-unsupported`,
`unknown-route`; `maxPerRequest` 8; `authHeaders` `cookie`. Left out, with reasons:
- `auth-wrong-scheme`: on a cookie it repeats the request as it was (#1189).
- `field-*` and `pagination`: the only JSON request is the JSON sign-in, and its field drafts and every pagination draft
  answer a page that carries a fresh CSRF token. A probe has no capture, so that token would differ between any two runs.

Each endpoint is probed once, from its first request. The corpus therefore puts each public page's anonymous request first
(the created article is shown signed out before it is shown to Ada).
Its auth probes then come from login-protected endpoints only, where they answer a redirect or a 403 without a token. If
the A/A scout shows a probe answering a page with a token, the fix is an amendment that removes that kind, never a mask.

Every page carries the layout, so every page request also checks the session and flash plumbing.

## Pass criteria

- Every item of the report (requests, probes, access matrix, tables) passes at the project's default thresholds and
  normalisers: no waiver, no `mask`, `ignore` or extra normaliser in the config, `failOn: any`. A request the original
  answers is never dropped from the corpus to make the run pass.
- The noise floor (the original against its own second run) is 0. If it is not, the cause is fixed in the setup (order,
  clock, environment, captures), never in a threshold.
- The port: `koa` raised, everything else at the original's locked version, no new dependency. Changes only where Koa 3
  needs them, each with a comment naming the change. No clean-up that Koa 3 would allow. Where Koa 3 answers differently,
  the port keeps Koa 2's answer: the redirect body, the `.js` type, the query's pair limit, the quoted cookie.
- Planted defects, written now (below). Each goes into a fresh copy of the finished port, one at a time, with
  `scripts/api-proof/mutants.mjs` on the hosted workflow ("API seeded defects"). Each is recorded as caught or missed, with
  the reason. The unchanged control must have no finding. A miss is reported as a miss. A defect that cannot be applied is
  reported as not run and stays counted.
- The proof that counts is the hosted run on `main`. The application passes with every item; otherwise it is recorded as
  failed.

Scouts, after the rig and the corpus are committed and before any port file exists. They are never-merged branches, and
their results are read only after the port's first hosted run is dispatched. If one must be read earlier (an A/A failure
that blocks the rig), an amendment says so, and every port change learned from it is marked in `PORT-LOG.md`.

- `koa3/scout-aa`: the original in the port's place (A/A). Predicted: every item passes, noise 0.
- `koa3/scout-bump`: the original with only `koa` raised to ^3.3.1, no code changed. Predicted: it starts and serves, and
  the only differences are the four rows above. (1) The body of every HTML-branch redirect (corpus and auth probes). (2) The
  type of the JS bundles. (3) home's 1000-pair request (page 2 on Koa 3) and sign-in's 1000-pair token (302 on Koa 3,
  403 on Koa 2). (4) The two quoted-cookie requests of access (signed in on Koa 3).

Planted defects, fixed before the port. Each is a realistic Koa 3 upgrade mistake. Each patch edits one file of the
finished port and touches neither `package.json` nor `yarn.lock` (a version bump needs both, and a planted defect patches
one file: amendment 4 of fastify4-to-fastify5). The intent and the expected catches are fixed here; the patches come with
the port.

| Id | Defect | Koa 3 change | Requests expected to show it |
|---|---|---|---|
| redirect-body-koa3 | the port keeps Koa 3's redirect body | redirect body | every HTML-branch redirect: articles-anon/missing-article and new-html, sign-in success, query and JSON sign-ins, users/logout, articles create and updates, the passwords redirects, and the auth probes of login-protected endpoints |
| redirect-link-in-text | the port's restored redirect also writes the link in the text branch | redirect body | articles-anon/new-text and new-json |
| redirect-not-escaped | the port's restored redirect body drops `escape-html` on the URL | redirect body | none expected: every redirect target is a fixed path without `<`, `>`, `&` or quotes. A miss is predicted |
| js-type-koa3 | the port keeps `text/javascript` for `.js` | `mime-types` 3 | http/application-bundle, http/articles-bundle |
| js-type-no-charset | the port sends `application/javascript` without `charset=utf-8` | `mime-types` 3 | http/application-bundle, http/articles-bundle (content-type parameters) |
| query-no-pair-limit | the port keeps `URLSearchParams` parsing without Koa 2's 1000-pair limit | query parser | home/page-after-1000-pairs, sign-in/query-token-after-1000-pairs |
| quoted-cookie-accepted | the port keeps `cookies` 0.9's unquoting of a quoted session cookie | `cookies` 0.9 | access/quoted-session-new-article, access/quoted-session-users |

Not planted: a middleware left on a version that refuses Koa 3, and "raise every koa-* package with Koa". The first does
not exist here (no middleware has a Koa peer range). The second needs `package.json` and `yarn.lock` changed together.
`ctx.back`, `ctx.origin`, generator middleware and null bodies have no place in this application.

Rules for the port: written from this pack's files, the application's source, the Koa migration guide
(`docs/migration-v2-to-v3.md`), the Koa release notes from 2.14.1 to 3.3.1 and the source of Koa and of the packages it
moved (`cookies`, `mime-types`, `mime-db`, `http-errors`, `type-is`). Each rule names its page or file. The whole port
is written before anything is compared, and the numbers of the first complete hosted run are kept as they are. Every place
where the pack was wrong or silent is logged in `PORT-LOG.md`.

## Not compared

- `/news`: it calls the Hacker News API live (`services/hacker_news.js`). It is not in the corpus, so it is in neither the
  matrix nor the probes.
- The Redis page cache (off on both sides, above), pm2, upstream's Node 14 image, other Node versions.
- The client in a browser: the bundles are compared as files (type and bytes). webpack builds them from the same sources
  on both sides, so their names and bytes are predicted identical. A difference there is a finding, not masked.
- Values the setup removes, each by its own mechanism. CSRF tokens: the captures above. Session cookie values: the cookie
  comparator never reads a value, only the attributes and the lifetime. ISO times in a page (the home page's
  `__PRELOADED_STATE__`): the default timestamp normaliser.
- Pages that list an article the corpus created. The home page prints each article's time as `YYYY-MM-DD HH:mm` (the
  title of its `<time>`, `components/timeago.jsx`), which no normaliser reads and which depends on the minute each side
  ran. So list pages come before the first create, and a created article is shown only at `/articles/:id`, which prints
  relative time (`helpers.timeAgo`, moment's "a few seconds ago" under 45 seconds). The seeded articles print a fixed date
  and "N days ago", the same on both sides unless a run crosses midnight UTC.
- Timing, logs, concurrency, session expiry (one day), the status line's reason phrase (not recorded), and the headers the
  comparator leaves out by design (`Content-Length`, `Connection`, `Date`, `ETag` and `Last-Modified` of static files).
- The probe kinds left out above, with their reasons.
- Koa 3 changes this application does not reach (rows marked "none" above): covered by the rules and by the planted
  defects where a request can show them.

## Amendments

<!-- Each change after the pre-registration commit is an amendment here, including corrections from review before the
rig and the corpus: the UTC date and time the text was written, what changed, why, and its predictions. A later edit of
an amendment is marked as such. -->

Each amendment gives the UTC time its text was written. Never change a criterion to fit a result.

- **Amendment 1, 25 December 2026, 09:18Z (UTC): corrections from review, before the rig and the corpus.** No rig,
  corpus, scout or port file exists yet, so no run is affected. The review of #1203 checked the four predictions and their
  citations. What follows replaces the text above where they disagree.

  Predictions:
  1. Query (the row on `ctx.query`). The limit applies to "1000 or more" pairs before `page` or `_csrf`, not "more than
     1000". Node's `querystring` keeps the first 1000 pairs, so a key in pair 1001 or later is dropped. A **new predicted
     difference**: a query string that starts with `?`. In `/??page=2`, Koa's `ctx.querystring` is `?page=2`. Node's
     `querystring` reads the key `?page`. `URLSearchParams` drops one leading `?` and reads `page`. So home shows page 1 on
     Koa 2 and page 2 (empty) on Koa 3. And `/users/sign_in??_csrf=<token>` with the token only there answers 403 on Koa 2
     and 302 on Koa 3. Koa 2's query object has no prototype, while Koa 3's is a plain object whose keys are own
     properties. kails reads only `page` and `_csrf`, so that part is not reached. The predicted differences are now five.
  2. Cookie (the row on `cookies` 0.9). Koa 2 answers a quoted session as signed out, with a fresh `kails.sid` and
     `kails.sid.sig` in `Set-Cookie`. `cookies` 0.8 first sets a deletion of `kails.sid.sig`. `koa-session` then commits
     the new anonymous session (with the CSRF secret it got), and with `overwrite` its pair replaces that deletion. So
     `Set-Cookie` shows a new pair, not a deletion. The quoted session is Ada's signed-in one, sent from its own variables
     `ada_sid` and `ada_sig`. They are captured at Ada's sign-in and never overwritten. Koa 3 then shows her signed in.
  3. `koa-flash-message` is locked at 0.1.6 (range `^0.1.4`), not 0.1.4.
  4. `type-is`: Koa 3.3.1 asks `^2.0.1`, which resolves to 2.1.0. That version parses with `content-type` 2 (lenient)
     and then tests with `media-typer` 1.1. Against `type-is` 1.6.18 (`media-typer` 0.3) they differ only on malformed
     values. The corpus sends none, so the prediction stays "none".

  Application facts:
  5. The commit time: the text was written by 08:45Z, and commit ef2413ff is 08:46:04Z.
  6. Upstream: the last code change by the author is 26 February 2023 ("fix: asset url issue", #110). The three commits of
     14 March 2026 are Dependabot merges (webpack, vm2, dottie). Koa stays locked at 2.14.1. Strike "upstream keeps its
     dependencies current".
  7. Size: 14 routes on 12 paths is right, but the sentence counted `GET /` twice. Strike "plus `GET /` for the list";
     `/` is already in "home and about (2)".
  8. The editor entry also builds a bundle (`editor_bundle-<hash>.js` and its CSS; `config/webpack/base.js` has three
     entries). `txt` is among the served extensions (webpack writes `*.LICENSE.txt` next to the minified bundles), and it
     keeps `text/plain`. The `.js` prediction covers all three bundles.

  Seed:
  9. Decision: the two seeded articles are dated 2026-01-01T10:00:00Z, not 2026-12-01. moment rounds days, so with the
     old date the text "24 days ago" turns into "25 days ago" at 22:00Z. A run that straddled that time would print two
     texts. Dated a year back, the articles print "a year ago" until about July 2027 on both sides. Their fixed date
     prints as `2026-01-01 10:00`.

  Corpus (exact counts; 84 requests). A first anonymous request is sent with **no** `Cookie` header:
  - home 13: `/`, `?page=2`, `?page=abc`, `?page=0`, `?page=-1`, `?page=1000000`, `?page=2&page=3`,
    `?limit=0&offset=-1` (keys kails never reads), `?page=2` after 999 filler pairs (pair 1000, the same on both),
    `?page=2` after 1000 filler pairs, `/??page=2`, `Accept: application/json`, `HEAD /`.
  - about 1.
  - articles-anon 7, as listed above.
  - http 14: `/favicon.png`; the application, articles and editor JS bundles; the application and editor CSS; the
    manifest; `/404.html`; an unknown page; `OPTIONS /articles/1`; `DELETE /articles/1` without a token; malformed JSON;
    `/%E0%A4%A`; a form over 56 kB. The bundle paths are captured from the pages.
  - sign-in 17:
    - the form (session and token captured);
    - no token; a wrong token; no password; a wrong password;
    - five hand-written field cases on a JSON body that carries the token: `email` missing, `null`, a number, empty, and
      300 characters (they re-render the form with a warning or without one);
    - the token only in the query; the token after 1000 filler pairs; `??_csrf=`; a JSON body with the right password;
    - the form with the right password as Ada (302; `ada_sid` and `ada_sig` captured here, never overwritten);
    - the form while signed in; `/` signed in with the flash.
  - users 4, as listed above. The signed-in logout uses a session other than Ada's captured one.
  - access 5: a garbage `kails.sid` on `/articles/new`; `kails.sid` without a signature; Ada's session in quotes on
    `/articles/new` and on `/users`; a garbage cookie on `/passwords/edit`.
  - articles 16: Ada's re-sign-in (form and post: a fresh session after the users and access groups); the form; create
    without a title; a title over 100 characters; create; show it signed out, then as Ada; edit; update by `_method=put`;
    update by `PUT`; update without a description; Ben's sign-in (form and post); Ben edits Ada's article (redirect);
    `PUT /articles/999` (redirect).
  - passwords 7: signed out, edit (302); as Ben: edit; a wrong old password; a confirmation that does not match; a good
    change; Ben's re-sign-in with the new password (form and post).

  Probes:
  - Kinds unchanged. The reasons are corrected.
    - `field-*` drafts come only from a first request whose body is parseable JSON. Every endpoint's first post here is
      a form, so the kind would make no probe.
    - `pagination` drafts from the first request's own pagination keys (`src/modes/api/corpus/probes.ts`, line 105,
      includes `page`). Each GET endpoint is first requested here without a query, so the kind would draft `limit` and
      `offset`, which kails never reads. The hand-written home requests cover `page`.
  - Decision: the field and limit cases are hand-written corpus requests (above). Each has its `match:` captures, and the
    config has no CSRF normaliser.
  - Disclosed: `auth-garbage` keeps `kails.sid` and replaces the signature. So it tests the signature check, not an
    unknown session.

  Captures (what is captured and why). The captured-value normaliser masks every captured value wherever it appears.
  - Values a later request sends: the session pair, `ada_sid`/`ada_sig`, the forms' CSRF tokens, the created article's
    id, and the bundle paths.
  - Each page's `csrf-token` meta, whether or not a later request sends it. Every page carries a fresh random token that
    no two runs share. On a page whose token no later request sends, the capture is there only to remove the token. This
    is a capture working as a mask, and it is stated here as such.
  - The bundle names are masked in the pages through their captures. The bundles' bytes are compared in their own
    requests.

  Port, scouts, defects:
  - Port criterion: the port changes code only where Koa 3 fails or answers differently. It keeps Koa 2's answers for the
    redirect body, the `.js` type, the query (the pair limit and the leading `?`) and the quoted cookie. `PORT-LOG.md`
    records the `yarn.lock` diff with the reason for each changed entry.
  - It also records the run id and UTC time of each scout and of the port's first hosted run, and it marks every change
    made after a scout was read.
  - The Node 22 image is pinned to an exact tag and digest in the rig commit.
  - Scout `koa3/scout-bump`, wording completed. Predicted differences:
    1. The body of every redirect answered through the HTML branch: the corpus redirects in the list of
       `redirect-body-koa3` below, and the auth and `unknown-id` (`-1`) probes of login-protected endpoints.
    2. The type of the three JS bundles.
    3. The query requests: home's 1000-pair and `??` requests (page 2 on Koa 3), and sign-in's 1000-pair and `??` tokens
       (302 on Koa 3, 403 on Koa 2).
    4. The two quoted-cookie requests (Ada signed in on Koa 3, signed out with a fresh pair on Koa 2).
    No other difference.
  - Planted defects: 8, of which 7 are expected caught and 1 is an expected miss.
    - `redirect-body-koa3`, expected catches completed:
      - articles-anon: missing-article, new-html;
      - sign-in: the signed-in form, every successful sign-in (query, JSON, form, Ada's and Ben's);
      - users: both logouts;
      - access: the garbage, unsigned and (on Koa 2) quoted cookies on `/articles/new`, the garbage cookie on
        `/passwords/edit`;
      - articles: create, both updates, Ben's edit of Ada's article, `PUT /articles/999`;
      - passwords: signed-out edit and the three redirects of the update;
      - probes: the `unknown-id` `-1` probes and the auth probes of login-protected endpoints.
    - `js-type-koa3` and `js-type-no-charset` also expect http/editor-bundle.
    - `query-no-pair-limit` expects the two 1000-pair requests and the two `??` requests.
    - New: `query-leading-question-mark`. The port's query restoration keeps the 1000-pair limit but drops a leading
      `?`, as `URLSearchParams` does. Expected caught by home/double-question-mark and sign-in/double-question-mark-token.
  - Feasibility:
    - The port's redirect restoration inlines its own HTML escape, so `redirect-not-escaped` removes it in one file.
    - The port sets the `.js` type with `ctx.type`, so Koa adds the charset. `js-type-no-charset` sets the header
      directly.
    - Four defects (`redirect-body-koa3`, `js-type-koa3`, `query-no-pair-limit`, `quoted-cookie-accepted`) are subsets
      of `koa3/scout-bump`: the scout already shows what each one undoes.
  - No planted defect covers a row marked "none". Those rows rest on the rules and the source only.

  Not compared, added: `articles.created_at` and `updated_at` (clock values) stay out of the table comparison. The
  created article's answers are compared through its captured id.

  Added 25 December 2026, 09:21Z (UTC): corrections from review, round 2. They replace the matching text of this amendment.
  - The `field-*` reason: every endpoint's first post here is a form, except `POST /users/sign_in`, whose first request
    is http's malformed JSON; it does not parse, so the kind would make no probe.
  - The field case with `email` as a number: expected 500 (a PostgreSQL varchar = integer error), the same on both
    sides. Each field case's `expectStatus` is set from the original's answer.
  - The capture list is closed: no other value is captured. A new capture is an amendment that names the value, as a
    mask would be.
  - Not compared, by choice: `articles.created_at` and `updated_at` (clock values) stay out of the table comparison. A
    timestamp treatment would check their presence and shape, and Koa 3 does not write them. The only check on the created
    article's time is the show page's relative time.
  - Added 25 December 2026, 09:22Z (UTC), replacing the line above that begins "Not compared, by choice" (its subject and
    reason were filled in by me, not taken from the review): Not compared, by choice: `articles.created_at`/`updated_at`
    and `users.updated_at`. A `timestamp` treatment would check their presence and shape, and Koa 3 does not write
    them. The only check on the created article's time is the show page's relative time ("a few seconds ago").
