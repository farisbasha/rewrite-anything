# Pre-registration: react-to-svelte

Written 21 December 2026, **before any line of the port exists**. The original was built and captured locally on macOS (one
desktop and one phone capture, to choose the states and to check that each one is reached) and on GitHub-hosted runners in a scout
run on a branch that is never merged, with the original built in the port's slot as well (run 50683038602, judge commit of
branch `react-to-svelte/scout`). Nothing was ported.

Why this pair: React and Svelte both build single-page front ends from components, but the way state flows is different. React
re-runs a component function on every change, keeps state in `useState`, runs side effects in `useEffect` with a dependency list,
shares state through `createContext` and `useContext`, and gets routes from a router library (`react-router-dom` with `HashRouter`,
nested `<Route>` elements, `<Outlet>`, `useParams`, `useLocation().state`, `useNavigate`). Svelte 5 compiles components once: state
is a `$state` rune, derived values are `$derived`, effects are `$effect` with no dependency list (it tracks what it reads), context is
`setContext` and `getContext` at component setup, markup is a template with `{#if}`, `{#each ... (key)}` and `bind:value`, and
SvelteKit routes are folders under `src/routes` with `+layout.svelte`, `+page.svelte`, params and `goto(..., { state })`. React
libraries the app uses (`markdown-to-jsx`, `react-paginate`) have no Svelte component of the same name.

## Application

- Repository: https://github.com/TonyMckes/conduit-realworld-example-app (the `frontend/` workspace)
- Commit: 5e127d8569b300e0a21dc2c20ea680da4967b1aa
- Licence: MIT, `LICENSE` at that commit ("MIT License Copyright (c) 2021 RealWorld")
- What it is and who uses it: a RealWorld ("Conduit") implementation, the Medium-like blog that the RealWorld project
  (gothinkster/realworld, about 80,000 stars) specifies for comparing front ends; this one is React 19.2 + Vite 7 with a Node
  backend in the same repository (about 300 stars). It is already the proven original of `packs/react-vite-to-nextjs`
  (`examples/conduit`, the same pin, the same `build-original.sh` line), so its build is known to be reproducible on hosted runners.
- Size: 9 routes (`/`, `login`, `register`, `settings`, `editor`, `editor/:slug`, `article/:slug` with an index child,
  `profile/:username` with two child routes, `*`), 2 contexts, 1 custom hook, 16 services, 30 components; 34 states compared on two
  viewports (68 results).
- Candidates you looked at and why you did not use them:
  - gothinkster/react-redux-realworld-example-app (the entry in `packs/wanted.yaml`, MIT): React 16 class components with Redux and
    `react-router` 4 through `connected-react-router`, no hooks; a port from it says little about hooks, effects and context, which
    is what React code people migrate today is written in. Kept as a second-application candidate.
  - The React 19 + Vite Conduit of this pin: hooks (`useState`, `useEffect`, `useContext`, a custom hook), two contexts, nested
    routes with `<Outlet>`, route state, guards in effects, five forms, keyed lists, two React-only libraries. Chosen.
  - bartosiak/online-tennis-shop and actualbudget/actual (the other originals of `react-vite-to-nextjs`): the shop has few states with
    forms; Actual is a large application whose state lives in a worker and a sync server, too big for a first Svelte port.

| Part of React | Where in the original |
|---|---|
| `HashRouter`, nested `<Routes>` with a layout route (`<App>` with `<Outlet>`), index routes, child routes, a catch-all outside the layout | `src/main.jsx`, `src/App.jsx` |
| `useParams`, `useLocation().state` (route state passed by `<Link state>`), `useNavigate` with `replace` | `routes/Article/Article.jsx`, `components/AuthorInfo`, `components/ArticleEditorForm`, `components/ArticleMeta` |
| `NavLink` with `end` and an active class callback | `components/NavItem` |
| `createContext` + provider + hook (`useAuth`), state initialised from `localStorage` at module load, an effect that refetches the user when the headers change | `context/AuthContext.jsx` |
| A second context nested inside a route (`FeedProvider`) whose effect resets the tab when the auth state changes | `context/FeedContext.jsx`, `routes/Home.jsx` |
| A custom hook with `useState` + `useEffect` and a dependency list (`useArticles`) | `hooks/useArticles.js` |
| Effects that fetch on mount (`PopularTags`, `CommentList` with a trigger dependency) and guards that redirect in an effect (`ArticleEditorForm`, `SettingsForm`) | components |
| Controlled forms (`value` + `onChange`), a submit handler with `preventDefault`, errors thrown by a service shown by the parent (`onError`) | `components/LoginForm`, `SignUpForm`, `SettingsForm`, `ArticleEditorForm`, `CommentEditor`, `components/AuthPageContainer` |
| Lists with `key` (articles by slug, tags by name, comments by id), an item replaced in a list after a request (`favorite`) | `components/ArticlesPreview`, `ArticleTags`, `CommentList`, `PopularTags/TagButton` |
| Conditional rendering with `&&` and ternaries, fragments, `style={{ color }}`, `className` template strings | everywhere |
| React-only libraries: `markdown-to-jsx` 9.7.9 (`<Markdown options={{ forceBlock: true }}>`), `react-paginate` 8.3.0 | `routes/Article/Article.jsx`, `components/AuthorInfo`, `components/ArticlesPagination` |
| `window.alert` and `window.confirm` in handlers | `FavButton`, `FollowButton`, `ArticleAuthorButtons`, `CommentList` |
| **Not exercised** | `React.StrictMode` double effects (development only), `reportWebVitals`, the tests in `src/**/*.test.js`, deleting an article or a comment (see "Not compared") |

## Proof kind and setup

- Kind: web (card `harness/contrib/pack-web.md`), folder [examples/conduit](../examples/conduit/).
- Data: an offline mock API written for this pack, [mock-api/server.mjs](../examples/conduit/mock-api/server.mjs), on port 18095. It
  follows the original's own backend at the pin (`backend/` of the same repository, its controllers, `helper/customErrors.js`,
  `helper/helpers.js` and `middleware/errorHandler.js` were read): the same routes, `offset` is a page index that the backend
  multiplies by `limit`, newest article first, comments in the order they were written, errors as `{errors: {body: [message]}}` with
  the backend's messages and statuses, the backend's `slugify`. Fields the front end does not read (ids, `updatedAt` of users) are
  left out. Its data is made up for this pack ([mock-api/data.mjs](../examples/conduit/mock-api/data.mjs)):
  five users (one without a picture or bio), seven articles (three pages of three), two comments, eight tags, avatars as flat
  coloured SVGs served by the mock. It keeps what the flow writes (favourites, follows, comments, settings, a new article) in memory;
  [reset.sh](../examples/conduit/reset.sh) restores the seed before every capture run of either side (`reset` in `web-proof.json`).
  Within a run the states see what earlier states wrote (the comment state, after the follow state, shows "Unfollow chen ( 1 )"):
  **the order of the flow file is part of this registration**, and both sides run it in that order.
- Build: [build-original.sh](../examples/conduit/build-original.sh), the script of `react-vite-to-nextjs`: it checks out the pin,
  adds **one line** to `frontend/src/main.jsx` that points axios at the mock (the app relies on Vite's dev proxy for `/api`, a
  built folder has none), installs the frontend workspace without install scripts and runs `vite build`.
- Clock: frozen at the default, 2 March 2026. Sign-in is kept in `localStorage`, not in a cookie, so the frozen clock does not expire
  it; every state starts in a new browser profile, so a signed-in state signs in through the form first.
- Headless Chrome of the runner image, phone 384 x 762 (`galaxy-a22-5g`) and desktop 1280 x 900, light, `pageChecks.console` on.
  Fonts and icons come from the third-party stylesheets the original's `index.html` links (Ionicons 2.0.1, Google Fonts); the port
  links the same ones.
- The flow drives the forms with `type` (one `input` event per field, which both React's `onChange` and Svelte's `bind:value`
  read) and taps the buttons by their text.

## What will be compared

[examples/conduit/flow.json](../examples/conduit/flow.json), 34 states, 68 results. Every state starts from a fresh page load in a
new browser profile; the states that need a user sign in as `jake` through the form first.

| Id | Request or state | How it is reached | Why it matters |
|---|---|---|---|
| home | home | `/` | layout route + index route; the global feed (keyed list, `useArticles` effect), popular tags (mount effect), banner, pagination markup of `react-paginate` (3 pages) |
| home-tag | home-tag | tap the `dragons` tag | context state change without navigation: the tag tab appears, the effect refetches with the tag |
| home-page-2 | home-page-2 | tap "Page 2" | the page index sent as `offset`, the list replaced in place, the active page moved |
| article | article | `/#/article/how-to-train-your-dragon` | a param route that fetches; Markdown (heading, lists, quote, inline and block code, table, link) through `markdown-to-jsx`; signed-out prompt; comments effect |
| article-from-list | article-from-list | home, click the "Notes on sourdough" preview | `<Link state>`: the page renders from the route state |
| article-missing | article-missing | `/#/article/no-such-article` | 404 from the API, `navigate('/not-found', { replace: true })`, the catch-all page |
| profile | profile | `/#/profile/anna` | nested route with an index child, avatar, Markdown bio, signed-out Followers button, the author's articles |
| profile-favorites | profile-favorites | `/#/profile/anna/favorites` | the second child route, the active pill (`NavLink end`) |
| profile-empty | profile-empty | `/#/profile/dora` | the empty text of a child route |
| profile-no-image | profile-no-image | `/#/profile/ben` | the default avatar asset, no bio |
| profile-missing | profile-missing | `/#/profile/nobody` | a failed profile request redirects to the not-found page |
| login | login | `/#/login` | the sign-in form |
| register | register | `/#/register` | the sign-up form |
| login-error | login-error | wrong password, Login | a service error passed up through `onError` into the parent's error list (422) |
| register-error | register-error | taken e-mail, Sign up | the same for the sign-up form |
| not-found | not-found | `/#/no-such-page` | the catch-all route outside the layout (no header or footer) |
| editor-signed-out | editor-signed-out | `/#/editor` | a guard in an effect: signed out, redirect home |
| settings-signed-out | settings-signed-out | `/#/settings` | the settings guard |
| home-signed-in | home-signed-in | sign in | the auth context set from the form, the feed tab defaulting to Your Feed, the signed-in navigation |
| home-signed-in-global | home-signed-in-global | sign in, Global Feed | favourite states of the signed-in user |
| user-menu | user-menu | sign in, click the user menu | local state toggling `style="display: block"` |
| logout | logout | sign in, user menu, Logout | the auth context cleared, the feed tab effect back to Global Feed, the banner back |
| article-signed-in | article-signed-in | sign in, `/#/article/how-to-train-your-dragon` | Follow and Favorite with text, the comment form, a delete button only on the user's own comment |
| article-own | article-own | sign in, `/#/article/notes-on-sourdough` | Delete Article and Edit Article for the author |
| profile-self | profile-self | sign in, `/#/profile/jake` | Edit Profile Settings for the user's own profile |
| settings | settings | sign in, `/#/settings` | a form initialised from the context |
| editor | editor | sign in, New Article | the empty editor (`NavLink` active) |
| editor-edit | editor-edit | sign in, own article, the Edit Article link | the editor filled from route state, "Update Article" |
| editor-error | editor-error | sign in, publish a title that exists | the API's 422 message in the editor |
| favorite | favorite | sign in, Global Feed, the first heart | the API's article merged into one item of the keyed list |
| follow | follow | sign in, `/#/profile/chen`, Follow | the follow button and its count updated from the response |
| comment-posted | comment-posted | sign in, `/#/article/a-field-guide-to-moths`, type and post a comment | the comment list refetched through its trigger, the field emptied |
| settings-saved | settings-saved | sign in, settings, change the bio, Update Settings | the submit button hidden until the next edit |
| editor-published | editor-published | sign in, New Article, fill in, Publish | `navigate` to the new article's page, which fetches it |

Captures opened before writing this file: every state of the original at both viewports from the hosted scout run 50683038602
(the `original-a` captures, 68 screenshots, looked at as contact sheets), and before that local macOS captures of the same build.
Each shows what its row says: the feeds and their tabs (the tag tab, page 2 with articles 4 to 6, Your Feed with anna's two
articles), the article page with its Markdown (heading, ordered list, quote, inline and block code, the table without borders, the
link), the two not-found pages, the profiles (dora's empty list, ben's default avatar), the three error messages ("Wrong
email/password combination", "Email already exists.. try logging in", "Title already exists.. "), the guards on the home page,
the opened user menu, logout back to the banner, the author's Delete and Edit buttons, the editor filled from the route state, the
favourite at ( 4 ) and active, "Unfollow chen ( 1 )", the posted comment with its delete button, the settings form without its
button, and the published article "My first loaf". The addresses of the redirecting states are in their `page.json` (local
captures): the guards end on `/#/`, the two missing items on `/#/not-found`, editor-edit on `/#/editor/notes-on-sourdough`,
editor-published on `/#/article/my-first-loaf`. On the phone some states are below the fold in the screenshot and in the element
tree only (the posted comment).

Noise measured while preparing this file (hosted scout run 50683038602, GitHub-hosted ubuntu, the original built and captured in
both slots, so the judge compared the original with itself): **0 px in all 68 results**, both comparators pass 68 of 68
(`summary.verdict` pass), every state captured, no capture retry.

## Pass criteria

- Every state at both viewports (68 results) passes structure at the default same-browser tolerances, replica at the original's own
  noise floor (0 px if it stays clean) and the console check; no waiver, no ignore rule, no hand-typed tolerance; a state that is
  not captured fails.
- The port: Svelte 5 with runes only (`$state`, `$derived`, `$effect`, `$props`; no `writable` stores, no `export let`, no
  `$:`), SvelteKit 3 with `adapter-static` and `router: { type: 'hash' }` so that the addresses stay `/#/...`, one route folder per
  React route (a layout group for the page shell, the catch-all outside it), `setContext` / `getContext` with a `$state` object for
  the two contexts, `goto(..., { state, replaceState })` and `page.state` for route state, templates with `{#if}`, `{#each ... (key)}`
  and `bind:value`. The original's services keep axios (the HTTP layer is not what this pair is about). No React code in the port.
  The original's stylesheets (`styles.css`, `index.css`), `public/` files, the avatar asset and the third-party `<link>` tags are used
  unchanged. Markdown through `markdown-to-jsx` 9.7.9's own HTML entry (`markdown-to-jsx/html`, the original's version and options);
  the pagination written in Svelte from the markup `react-paginate` 8.3.0 renders (its source at that version). If an audit flags a
  dependency of the port, the fix is made in the port in its own pull request and its result is reported; the original stays pinned.
- At least twelve planted defects, written now (below), each caught or missed with a reason, plus an unchanged control copy that
  must pass; run on a GitHub-hosted runner (`web-mutants.yml`) and cited by run id.
- The proof that counts is the hosted run on `main`. The application passes with 68 of 68; otherwise it is recorded as failed.

Planted defects, fixed before the port (each goes into a fresh copy of the finished port, one at a time):

| Id | Defect | State expected to show it |
|---|---|---|
| offset-times-limit | the pagination sends `page * limit` as `offset` (the "obvious" fix of the original's page index) | home-page-2 |
| list-effect-untracked | the list effect reads its inputs inside `untrack`, so it runs once and a tag tap does not refetch | home-tag |
| active-page-stuck | the pagination keeps page 1 active after a page change | home-page-2 |
| auth-not-reactive | the auth context holds a plain object instead of `$state`: signing in does not update the navigation | home-signed-in |
| feed-tab-global | the feed tab is initialised to Global Feed and the effect that follows the auth state is removed | home-signed-in |
| tab-effect-dropped | only the effect that follows the auth state is removed (the initial tab stays right) | logout |
| logout-keeps-user | Logout clears `localStorage` but not the context | logout |
| editor-guard-dropped | the editor's signed-out redirect is removed | editor-signed-out |
| not-found-in-shell | the catch-all page is rendered inside the layout (header and footer shown) | not-found |
| missing-article-stays | a 404 for an article does not redirect to the not-found page | article-missing |
| markdown-as-text | the bio is rendered as text instead of through the Markdown renderer | profile |
| default-avatar-dropped | a user without a picture gets an empty `src` instead of the default asset | profile-no-image |
| login-error-hidden | the parent's error list does not receive the service error | login-error |
| favorite-all-items | the favourite response is merged into every item of the list instead of the one with its slug | favorite |
| follow-count-stale | the follow button flips its text but keeps the old count | follow |
| comment-field-kept | the comment field is not emptied after posting | comment-posted |
| settings-button-kept | the submit button of the settings form stays after submitting | settings-saved |
| trash-on-all-comments | the comment delete button is shown on every comment, not only the user's own | article-signed-in |
| date-format-gb | dates are formatted with `en-GB` instead of `en` | home |
| route-state-ignored | the article page ignores the route state and always fetches | article-from-list (expected to be missed: the mock returns the same article as the list) |

Rules for the port: written from this pack's files, the application's source at the pin, the React, React Router, Svelte and
SvelteKit documentation, the source of `markdown-to-jsx` and `react-paginate` at the original's locked versions, and the DOM the built
original renders. No coordinate, size, colour or text value is taken from the original's captures or from a judge's output: CSS
comes from the original's stylesheets, markup from its components. The whole port is written before anything is compared; the
numbers of the first complete run are kept as they are. Every place where the pack was wrong or silent is logged in `PORT-LOG.md`.
No change to a comparator, a tolerance, the flow, the mock data or this state list after the port starts, except as a dated
amendment below.

## Not compared

Hover and focus styles, scrolling, the dropdown closing on `mouseleave`, deleting an article or a comment (after the sign-in tap the
capture's answer to `window.confirm` comes back as "Cancel" in a local check, so neither side deletes: issue #819; the states were
left out rather than compared as "nothing happened"), the alerts shown to a signed-out visitor who taps Favorite
or Follow, link targets (`href` values), the document title and `<head>`, `React.StrictMode` and development-only behaviour, server
rendering (the port is a static single-page build, as the original), the address bar after a navigation (read by hand in
`page.json`, not judged), other browsers, dark mode, the backend of the original repository (replaced by the mock).

## Amendments

<!-- Empty until the port starts. Each change after that: date, what changed, why. Never change a criterion to fit a result. -->

- 2026-12-21, during the port, no criterion changed: (1) SvelteKit 3 deprecates `goto`'s `replaceState` option for `replace`
  (the `GotoOptions` type of 3.5.3); the port passes `replace`, where the criterion above says `replaceState` (PORT-LOG entry 9).
  (2) The original renders the same `ArticleEditor` element for `editor` and `editor/:slug`; the port has one route folder for both,
  `editor/[[slug]]` (an optional parameter), so the form keeps its state as in the original.
  (3) The first hosted run of the planted defects (web-mutants, run 50692454292) was on a port whose forms used `value` with an
  input handler; the criterion asks for `bind:value`. The forms were changed to `bind:value` (the tag field keeps its handler,
  which splits the text) and the defects and the proof were run again on that port; the table in DEFECTS.md is the second run.
- 2026-12-21, written after the planted-defect runs 50692454292, 50701014407 and 50711516138 had finished, no criterion changed:
  this note replaces the last sentence of (3) above ("the table in DEFECTS.md is the second run"), which is kept as it was written.
  In 50692454292 and 50701014407 the defect runner (`examples/conduit/mutants.sh`, not the judge) scored `auth-not-reactive`
  `error`: with the defect the flow stops part-way (a later step finds nothing to act on), and the runner treated any missing
  state as a failed capture without judging the states it had. In commit 2d1ee3e6 (before run
  50711516138) the runner was changed to judge the states that were captured. That change turned `auth-not-reactive` from
  `error` into caught, and changed no other row (the other nineteen rows of 50711516138 equal those of 50701014407). The catch
  rests on three captured states that fail every check: `home-signed-in` (the state registered above), `home-signed-in-global`
  and `favorite`; five later states (`user-menu`, `logout`, `editor`, `editor-error`, `editor-published`) were not captured.
  The table in DEFECTS.md is run 50711516138. Known limit of the changed runner, disclosed and not used: its verdict would also
  count a mutant whose ONLY failing states are not captured as caught; no row of this run is in that case.
