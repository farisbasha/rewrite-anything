# Pre-registration: remix-to-react-router7

Written 23 December 2026, **before any line of the port exists**. The original was built from its pin with the committed lockfile
(classic compiler, node 22, macOS) and started once on the fixture database to read its pages with `curl`; then it was captured on
the hosted workflow with an unchanged copy of itself in the port's place (branch `remix-pack-scout`, not merged; run 51282781689; an earlier dispatch, 51277731199, stopped before capturing because the copy's server was started through `node_modules/.bin`, which the workflow's artifact does not carry),
only to check that every state below is reached and shows what its row says, and to see the noise floor. Nothing was ported.

Why this pair: Remix 2 was merged into React Router 7 ("Remix v2 ... React Router v7" is the Remix team's documented upgrade,
https://reactrouter.com/upgrading/remix), and Remix 2 receives no new features. The upgrade looks like an import rename, but it
also carries every Remix v3 future flag: single fetch (`json()` and `defer()` go away, `data()` carries a status), config routes in
`app/routes.ts`, new entry components, generated route types and, for an application still on the classic compiler, the move to
Vite. Each of those can change a page while the code still builds.

## Application

- Repository: https://github.com/remix-run/indie-stack
- Commit: 82002859ab6a643d132aefc8444a9042b66f4b79 (24 November 2024, "chore: update dependencies (#304)", the last code commit
  before the repository was archived on 28 April 2025)
- Licence: MIT, `LICENSE.md` at that commit (copyright Remix Software Inc. 2021, Shopify Inc. 2022-2023)
- What it is and who uses it: the Remix Indie Stack, one of the official Remix stacks `create-remix --template` offered: a notes
  application with sign-up, log-in, cookie sessions, Prisma on SQLite and Tailwind, meant as the start of a real application (about
  1,140 stars on GitHub). Remix 2 on the classic compiler (`remix.config.js`, `remix build`, `remix-serve`), React 18.
- Size: 10 route modules (the index, join, login, logout, a resource route `/healthcheck`, the `notes` layout with its index, `new`
  and `$noteId` children, and the root), 2 entry files, 3 server modules (session, user and note models), about 900 lines;
  23 states compared at 2 viewports, 46 results.
- Candidates you looked at and why you did not use them:
  - remix-run/blues-stack (MIT, about 970 stars): the same notes application on PostgreSQL in Docker; the same code with a heavier
    setup. Kept as a candidate for a second application of this pair only if it differs in code, which it does not.
  - remix-run/grunge-stack (MIT): the same application on AWS Architect and DynamoDB; needs an AWS sandbox to run.
  - epicweb-dev/epic-stack (MIT, about 5,550 stars): a far larger Remix application (Conform forms, LiteFS, mocked e-mail and OAuth),
    but it has already moved to React Router 7 in its own repository, so the answer is public at the next commits; a second
    application later, at a Remix 2 pin, with the same rule as below.
  - remix-run/examples (MIT): one feature per folder, too small for a proof of the whole upgrade.
  - The Remix tutorial's address book: it hot-links every avatar and its fake data has random ids and delays; React Router 7's own
    tutorial is the same application, so its answer is public too.
  - No React Router 7 version of this application exists in its repository (archived on Remix 2). React Router's own templates
    (remix-run/react-router-templates) are new starters, not a port of these notes; they are not opened for this port.

What of the upgrade it exercises, and what it does not:

| Part of the upgrade | Here |
|---|---|
| Classic compiler to Vite (`remix.config.js`, `ignoredRouteFiles`, `public/build`, `@remix-run/css-bundle`, a CSS import used in `links`, Tailwind found without a PostCSS step, `~/` path aliases, `<LiveReload />`) | `remix.config.js`, `app/root.tsx`, `tailwind.config.ts`, `postcss.config.js`, `tsconfig.json` |
| `@remix-run/node` and `@remix-run/react` imports, `remix-serve` | every route module, `app/session.server.ts`, `package.json` |
| `json()` without and with `{ status: 400 }` (single fetch) | root, `notes`, `notes.$noteId` loaders; `login`, `join`, `notes.new` actions |
| `throw new Response("Not Found", { status: 404 })` and a route `ErrorBoundary` with `isRouteErrorResponse` | `notes.$noteId.tsx` |
| `redirect` and `throw redirect` with a `Set-Cookie` header (cookie sessions, `createCookieSessionStorage`) | `session.server.ts`, `login`, `join`, `logout`, `notes.new`, `notes.$noteId` |
| Flat file routes: a layout with an index, a dynamic child and a static child; a pathless action route; a resource route | `app/routes/` |
| `useMatches` by route id (`"root"`) | `app/utils.ts` (`useOptionalUser`, `useUser`) |
| `RemixServer` with `abortDelay`, `isbot` with `onAllReady`/`onShellReady`, `RemixBrowser` | `app/entry.server.tsx`, `app/entry.client.tsx` |
| `meta` exports, `links` export, `useActionData`, `useSearchParams`, `NavLink` with an active class, `Form` posting to another route | `login`, `join`, `_index`, `notes` |
| No root `ErrorBoundary`: Remix's built-in error page for an unknown address | `app/root.tsx` |
| **Not exercised** | `defer` and `<Await>`, `useFetcher`, splat routes, a custom server (`@remix-run/express`), Cloudflare, `headers` exports, `shouldRevalidate`, `clientLoader`/`clientAction`, `handle`, the v1 route convention, the `routes` config option, file uploads. The pack's rules for these are backed by the upgrade guides only and are marked *docs only*. |

## Proof kind and setup

- Kind: web (`harness/contrib/pack-web.md`), the hosted workflow "Web proof (hosted)" on GitHub-hosted ubuntu runners with the
  image's Chrome, both sides in the same run, served by their own Node servers (`originalServer`, `portServer`) on the same port in
  turn. No local Chrome capture is made for this pack (shared machine rules of this lane).
- Setup: [examples/indie-stack/](../examples/indie-stack/). The original is built from its pin by `build-original.sh`: the
  repository has no lockfile and asks for `"@remix-run/*": "*"`, so the committed `package-lock.original.json` (resolved from its
  own `package.json` on 23 December 2026: every `@remix-run` package 2.17.5, React 18.3.1, Prisma 5.22.0) is copied in, then
  `npm ci` without install scripts, `prisma generate`, `remix build`. **One recorded change to the checkout**: the index route
  hot-links 13 pictures from user-images.githubusercontent.com (a stage photograph of a band and twelve third-party logos);
  `apply-placeholders.sh` points them at committed neutral pictures of the same file names, formats and intrinsic sizes, on both
  sides. No photograph and no third-party logo is captured; their boxes are.
- Server: `start-original.sh` creates a fresh SQLite file from the original's own migration and `db/seed.sql`, then runs the
  original's own `remix-serve ./build/index.js` with `NODE_ENV=production` and a fixed `SESSION_SECRET`. The port's server is
  started the same way on its own database file. `reset.sh` puts a side's rows back before every capture run (the flow signs up a
  user, saves a note and deletes one; those three states come last).
- Data: `db/seed.sql`, invented: `reader@example.com` with three notes (Groceries, Book club, Bike repair, in that order of last
  change) and `empty@example.com` with none, both with the password `rewrite-notes` (bcrypt, cost 10). Fixed ids and times.
- Clock: the default frozen page clock (2 March 2026 12:00 UTC, `now` in the flow). The pages show no time; the session cookie is
  a browser-session cookie (the flow never ticks "Remember me").
- Viewports: `galaxy-a22-5g` (phone, 384 x 762) and `desktop-1280`, light only (the application has no dark mode).
- `pageChecks.console` on; `pageChecks.withoutJavaScript` for `home`, `login`, `notes` and `note`: those pages must come from the
  server with their data.
- Target: React Router 7 framework mode, the newest 7.x when the port is written, its Vite plugin, `react-router-serve`, flat routes
  through `@react-router/fs-routes`; React, Prisma, bcryptjs, Tailwind 3 and the other dependencies at the original's locked
  versions.

## What will be compared

23 states x 2 viewports = 46 results ([examples/indie-stack/flow.json](../examples/indie-stack/flow.json)). Every state starts in a
new browser with no cookie; signed-in states log in through the form first (reader@example.com unless the row says otherwise).

| Id | Request or state | How it is reached | Why it matters |
|---|---|---|---|
| home | the index route, signed out | load `/` | the root loader's `user: null` read through `useMatches("root")`; the hero and logo row (placeholders); also without JavaScript |
| unknown-route | an address no route matches | load `/no-such-page` | the framework's built-in root error page (the root has no `ErrorBoundary`): Remix's markup and React Router's may differ |
| healthcheck | the resource route | load `/healthcheck` | a loader-only route answering a plain text `Response` ("OK") after a database count and a request to itself |
| login | the log-in form | load `/login` | `redirectTo` defaulting to `/notes`, the Sign up link carrying the query; also without JavaScript |
| join | the sign-up form | load `/join` | |
| notes-signed-out | `/notes` without a session | load `/notes` | `requireUserId` throws a redirect to `/login?redirectTo=%2Fnotes` |
| login-password-short | action error | email and a 5-character password, Log in | `json({ errors }, { status: 400 })` read by `useActionData`: Password is too short |
| login-wrong-password | action error | email and a wrong password, Log in | the 400 for unknown credentials: Invalid email or password |
| join-existing | action error | an existing email and a password, Create Account | A user already exists with this email |
| join-password-missing | action error | an email only, Create Account | Password is required (the browser's own check stops an empty email, not an empty password) |
| notes | signed in | log in from `/login` | the action's redirect with `Set-Cookie`, the `notes` layout (the user's email from the root loader, the list ordered by last change) and its index route; also without JavaScript |
| note | a note opened | log in, tap Book club | the `$noteId` loader, the active `NavLink`; also without JavaScript |
| note-not-found | a 404 inside the layout | log in, go to `/notes/no-such-note` | the loader's thrown 404 `Response`, the route's own `ErrorBoundary` with `isRouteErrorResponse`, inside the layout |
| notes-empty | a user without notes | log in as empty@example.com | No notes yet |
| new-note | the new-note form | log in, tap + New Note | the `notes.new` child inside the layout |
| new-note-title-required | action error | the form sent empty | Title is required |
| new-note-body-required | action error | the form sent with a title only | Body is required, the title kept |
| home-signed-in | signed in, the index route | log in, go to `/` | View Notes for reader@example.com |
| logout | signed out again | log in, tap Logout | `Form action="/logout"` posting to an action-only route, the session destroyed, the redirect to `/` |
| login-redirect-to | `redirectTo` honoured | load `/notes/note-groceries` signed out (redirected to the log-in form), log in | the path carried through the query, the hidden field and the action's `safeRedirect`: the note opens |
| note-created | writes: a note saved | log in, + New Note, a title and a body, Save | the action's redirect to `/notes/<new id>`, the list revalidated with the new note first |
| note-deleted | writes: a note deleted | log in, tap Bike repair, Delete | the `$noteId` action's redirect to `/notes`, the list revalidated without it |
| join-success | writes: a new account | `/join`, a new email and a password, Create Account | the user created, the session cookie set, the redirect to `/` signed in |

Noise: the scout run (above) captured the original against an unchanged copy of itself: the original against itself differs by 0 px in all 23 pairs at both viewports (noise floor 0 px), and the copy matched it in 46 of 46 results (structure, replica, console, and the four pages without JavaScript), no console message on either side. Every capture of the original was opened (addresses, element-tree texts, and the screenshots of `home` and `note`): each state shows what its row says. This is the original against itself, not a result of the pair. The criteria below hold
whatever the hosted run on the port measures.

## Pass criteria

- Every one of the 46 results passes the structural compare and the replica (pixel) compare at the project's default thresholds,
  with the budget measured from the original against itself, and the console check; for `home`, `login`, `notes` and `note` also the
  check without JavaScript. No waiver, no ignore rule, no hand-typed tolerance; a state that is not captured fails.
- The noise floor (the original against its own second capture) is 0 px; if it is not, the cause is fixed in the setup (data,
  clock, ordering), never in a threshold.
- Each capture of the original shows what the row above says (checked by opening the screenshots of the first hosted run on the
  port); a state that shows the log-in page, an error or an empty page on both sides where its row expects something else is
  reported as not covered, not as a pass.
- The port: React Router 7 framework mode with its Vite plugin and `react-router-serve`; no `@remix-run/*` package left in
  `package.json` or in `app/`; `app/routes.ts` with `flatRoutes()`; `ServerRouter` and `HydratedRouter` in the entry files; `json()`
  replaced by plain objects or `data()`; the route files, their names, JSX, class names and texts kept. No other dependency changes
  version.
- At least twelve planted defects, written now (below), each going into a fresh copy of the finished port one at a time, each
  recorded as caught or missed with the reason, scored from a hosted run, plus an unchanged control copy that must pass.
- The proof that counts is the hosted run on `main`. The application passes with 46 of 46; otherwise it is recorded as failed.

Planted defects, fixed before the port:

| Id | Defect | State expected to show it |
|---|---|---|
| css-without-url | the Tailwind stylesheet imported without `?url` in the root's `links` (`build.06`) | every state |
| status-dropped | the log-in action returns its errors as a bare object instead of `data(..., { status: 400 })` (`data.02`) | none: the status is not compared, the page is the same (expected missed) |
| redirect-to-ignored | the log-in action always redirects to `/` instead of the safe `redirectTo` | login-redirect-to, notes |
| not-found-returned | the note loader returns `{ note: null }` instead of throwing the 404 | note-not-found |
| boundary-dropped | the `$noteId` route loses its `ErrorBoundary` | note-not-found |
| root-id-renamed | `useOptionalUser` reads the matches of `"routes/root"` instead of `"root"` (`routes.02`) | home-signed-in, notes and every signed-in state |
| logout-get | the Logout form posts with `method="get"`: the action-only route's loader redirects without destroying the session | logout |
| active-link-lost | the notes list's `NavLink` class ignores `isActive` | note |
| list-order-flipped | the note list is ordered by last change ascending | notes |
| empty-text-changed | "No notes yet" says "No notes" | notes-empty |
| save-moved | the new-note form's Save button loses `text-right` (moved to the left) | new-note |
| resource-route-object | `/healthcheck` returns `"OK"` as data instead of `new Response("OK")` (`routes.03`) | healthcheck |
| hydrate-dropped | `entry.client.tsx` no longer hydrates (no `HydratedRouter`): links and forms fall back to full page loads | none expected: the settled pages are the same (expected missed; the console check may catch it) |
| default-boundary | the port renders React Router's built-in error page for an unknown address where the original drew Remix's (only if the port needs its own root `ErrorBoundary` to match, `routes.06`; otherwise the row is dropped with a dated amendment) | unknown-route |

Rules for the port: written from this pack's files, the application's source, the three upgrade guides and the React Router 7
documentation, and the HTML the built original sends. No coordinate, size, colour or text value is taken from the original's captures
or from a judge's output: the CSS is the original's own Tailwind build. The whole port is written before anything is compared; the
numbers of the first complete run are kept as they are. Every place where the pack was wrong or silent is logged in `PORT-LOG.md`.
No change to a comparator, a tolerance, the flow, the fixture rows or these lists after the port starts, except as a dated
amendment below.

## Not compared

- HTTP status codes and headers of the pages and of data requests (the 400 of an action, the 404 of a missing note, `Set-Cookie`
  attributes): the captures read the rendered page only (planted defect `status-dropped` shows this).
- The document head (`<title>` from `meta`, `<link>` and `<script>` tags, module preloads): the captures read the body.
- Focus after an action error (`useEffect` focusing the field with the error), the "Remember me" checkbox and its 7-day cookie,
  the "Email is invalid" branch of both actions (the browser's own check of `type="email" required` stops the submit first), the
  log-in and sign-up pages for a visitor who is already signed in (both redirect to `/`, the same as `home-signed-in`).
- Intermediate renders and requests: the pending UI while a form posts, the order and number of data requests (single fetch sends
  fewer), route discovery.
- Development only: `remix dev`, HMR, `<LiveReload />`, mocks (msw), the Cypress and Vitest suites, lint and type checks.
- Deployment: the Dockerfile, `fly.toml`, `start.sh` (database migration at boot), LiteFS.
- The real stage photograph and the twelve logos (placeholders on both sides), hover and focus styles, scrolling, other browsers,
  dark mode, other Remix or React Router versions.

## Amendments

<!-- Empty until the port starts. Each change after that: date, what changed, why. Never change a criterion to fit a result. -->
1. 23 December 2026, after the port was written and before any capture of it finished (the two hosted runs dispatched on the first port commit, 51291057994 and 51291063610, were cancelled without a result when the lockfile was moved): the planted defect `default-boundary` is
   dropped, as its row foresaw. React Router 7.18.8's built-in error page for an unknown address sends the same markup as Remix
   2.17.5's (`<main>` in `system-ui` with 2rem padding, `<h1>` "404 Not Found" at 24px, the same `<title>`); only the developer hint
   in its inline `console.log` names a different web address. Checked with `curl http://127.0.0.1:<port>/no-such-page` against both
   built servers on the build machine (PORT-LOG 13). The port therefore has no root `ErrorBoundary` to break, and thirteen
   planted defects remain (at least twelve were required). Nothing else changes.
