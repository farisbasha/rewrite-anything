# Pre-registration: redux-to-zustand

Written 23 December 2026, **before any line of the port exists**. The original was captured on the hosted workflow with an
unchanged copy of itself in the port's place (branch `zustand-pack/scout`, not merged; the run is named in "Amendments" once its
screenshots were opened), only to check that every state below is reached and shows what its row says. Nothing was ported.

Why this pair: Zustand keeps Redux's model (one immutable state, updates through functions, components that select what they
read) without the action types, reducers, provider, injectors and saga middleware around it. A port looks mechanical, but the
behaviour hides in the parts that go away: a saga's `takeLatest` cancels an older request, `delay` debounces typing, `select` reads
the store after the wait, a reducer clears the list when a load starts, a slice's initial state is read from `localStorage` when
the module loads, and selector equality decides what re-renders (Zustand 5 loops on a selector that returns a new object). The
port changes only how state is held: React, styled-components, the router, i18n, the build and every other dependency stay at
the original's locked versions, so any difference the proof finds comes from the Redux-to-Zustand rewrite.

## Application

- Repository: https://github.com/react-boilerplate/react-boilerplate-cra-template
- Commit: 535c85448e4fba15a3099dcd079fabf554050329
- Licence: MIT, `LICENSE` at that commit (copyright 2019 Maximilian Stoiber)
- What it is and who uses it: the official React Boilerplate template for Create React App (`cra-template-rb` on npm, about 1,800
  stars), the starting point of many React + Redux applications: React 18.2, Redux Toolkit 1.8 (`createSlice`, `createSelector`,
  `configureStore`), reducers and sagas injected per feature with redux-injectors 1.3, redux-saga 1.2, react-redux 7.2 hooks
  (`useSelector`, `useDispatch`), React Router 6, react-i18next, styled-components 5.3, built by react-scripts 5.0.1.
- Size: 2 routes (home, catch-all 404); 2 slices (theme, repository form), 1 saga, 6 selectors, 5 components that read or write
  the store; 13 states compared at two sizes. The Redux part is small; what it does is what every Redux application of this
  generation does, and each piece of it has a state below.
- Candidates you looked at and why you did not use them:
  - gothinkster/react-redux-realworld-example-app (MIT, about 5,600 stars, the catalogue's sample in `packs/wanted.yaml`): React
    16.14 with `connect` in 13 class components. Zustand 5 needs React 18 (its `peerDependencies`), and a class component cannot
    call a hook, so a port would also have to upgrade React and rewrite every class (the pair `class-components-to-hooks`), and the
    proof would no longer isolate the state rewrite. Its async work is a hand-written promise middleware, not thunks or sagas.
  - react-boilerplate/react-boilerplate (MIT, about 29,000 stars, `d19099af`): `connect`, reselect, immer reducers and sagas, but
    React 16.8 and webpack 4 with native image loaders that need install scripts; the same React 18 problem.
  - reduxjs/redux-essentials-example-app (RTK, `createAsyncThunk`, entity adapters): no licence file, so not usable.
  - angelguzmaning/ts-redux-react-realworld-example-app (MIT, about 230 stars): React 17 and RTK slices, but the store is called
    directly from components; fewer users, no saga or thunk.
  None was built or ported.

What of Redux it exercises, and what it does not:

| Redux part | Here |
|---|---|
| `createSlice` reducers written as Immer mutations | `githubRepoForm` (4 reducers: `changeUsername`, `loadRepos` clears the list and the error, `reposLoaded`, `repoError`), `theme` (`changeTheme`) |
| a slice's initial state read when the module loads | `theme`: `getThemeFromStorage() \|\| 'system'` (`localStorage` key `selectedTheme`, a raw string) |
| a side effect next to the dispatch | `ThemeSwitch` writes `localStorage` (`saveTheme`) before it dispatches `changeTheme` |
| `combineReducers` with reducers injected at mount (redux-injectors) | `useThemeSlice()` in `ThemeProvider`, `useGithubRepoFormSlice()` in the form; `state.x \|\| initialState` in every selector because a slice may not be injected yet |
| redux-saga: `takeLatest`, `delay`, `select`, `call`, `put` | `githubRepoFormSaga`: every keystroke dispatches `loadRepos`; the newest task waits 500 ms, reads the username from the store, fetches, and puts one of five results; an older task is cancelled |
| `createSelector` (memoised) and a derived value | 4 field selectors of the form; `selectTheme` maps `system` to the light or dark theme object with `matchMedia`, read once at load |
| `useSelector` / `useDispatch`, `Provider`, `configureStore` with the saga middleware and the injectors enhancer, `devTools` flag | `src/index.tsx`, `src/store/configureStore.ts` |
| **Not exercised** | `connect` / `mapStateToProps`, thunks (`createAsyncThunk` or a thunk middleware), RTK Query, more than one reducer in the root at start, cross-slice selectors, `redux-persist`, server rendering and hydration, the original's Jest tests. The pack's rules for these are backed by the Redux and Zustand documentation only and are marked so. |

## Proof kind and setup

- Kind: web (`harness/contrib/pack-web.md`), the hosted workflow "Web proof (hosted)" on GitHub-hosted ubuntu runners with the
  image's Chrome, both sides in the same run. No local Chrome capture is made for this pack (shared machine rules of this lane).
- Setup: [examples/react-boilerplate-cra/](../examples/react-boilerplate-cra/). The original is built from its pin by
  `build-original.sh` with its own `yarn.lock` (Yarn 1.22.22, install scripts off) and react-scripts 5.0.1 under node 22,
  `CI=false`. **One line of the checkout changes**, on both sides: the GitHub API address in the saga (the port: in the code that
  replaces it) points at the offline mock. **One address of the built `index.html` changes**, on both sides: the Google Fonts
  stylesheet (Inter) is served from a local copy (`offline/`). The port is built the same way from its own `package.json` and
  `yarn.lock` (the original's, with the Redux packages replaced by `zustand`).
- API: [mock-api/server.mjs](../examples/react-boilerplate-cra/mock-api/server.mjs), written for this pack, answers
  `GET /users/:username/repos` with one answer per username: 200 with six repositories (the initial username), 200 with two at once
  (`anna`), 200 after 2.5 s (`slow-user`), 200 after 30 s (`very-slow-user`), 200 empty, 404, 500, and an answer without a CORS
  header that makes `fetch` reject. Invented names and star counts. Stateless; nothing is written.
- Clock: frozen at the default, 2 March 2026 (no date is shown); timers run, and the capture waits for the page's own timeouts of up
  to 5 s (the saga's 500 ms delay). The language detector reads the browser's `en-US`.
- Headless Chrome, phone 384 x 762 (`galaxy-a22-5g`) and desktop 1280 x 900, `prefers-color-scheme: light`, `pageChecks.console` on.

## What will be compared

[examples/react-boilerplate-cra/flow.json](../examples/react-boilerplate-cra/flow.json), 13 states x 2 viewports = 26 results.
Every state starts from a fresh page load and an empty `localStorage`; `goto` loads a page again in the same profile.

| Id | State | How it is reached | Why it matters |
|---|---|---|---|
| home | page load: system theme (light in the capture browser), the form loads its initial username, six repositories | `/`, wait 1.5 s | the store's initial state; the load the form starts once at mount; the System radio checked |
| home-dark | the dark theme | `/`, click the label of "Dark" | an action called from a component; `ThemeProvider` re-renders from the selected theme; the Dark radio checked |
| home-light | the light theme chosen by hand | `/`, click "Light" | same colours as `home`, but the Light radio checked: the key and the derived theme are two selections |
| theme-after-reload | dark kept after a page load | `/`, click "Dark", `goto /` | the choice written to `localStorage` and read back into the initial state when the module loads (the raw key `selectedTheme`) |
| not-found | the catch-all route | `/no-such-page` | the store outside the form's page: theme read with no form store in use |
| not-found-dark | dark kept on the 404 page | `/`, click "Dark", `goto /no-such-page` | the saved theme read on a page without the form |
| repos-not-found | 404 after the six repositories were shown | type `nobody-here`, blur, wait | the load clears the list before the answer; "There is no such user" replaces the six rows |
| repos-empty | 200 with an empty list | type `no-repos-user` | "User has no repository" |
| repos-server-error | 500 | type `server-down` | "An error has occurred!" |
| repos-network-error | `fetch` rejects (no CORS header) | type `no-cors-user` | the rate-limit text; Chrome's CORS console error on both sides |
| repos-username-empty | the field emptied | type nothing | the username read from the store after the delay; "Type any Github username" |
| repos-loading | a request still pending at capture | type `very-slow-user` | the list cleared and the loading indicator shown while a load runs |
| repos-latest-wins | an older answer arriving after a newer one | type `slow-user`, wait until its request is sent, type `anna`, wait 3.5 s | `takeLatest`: anna's two repositories stay; slow-user's later answer must not replace them |

## Pass criteria

- Every one of the 26 results passes the structural compare and the replica (pixel) compare at the project's default thresholds,
  with the budget measured from the original against itself, and the console check; no waiver, no ignore rule, no hand-typed
  tolerance; a state that is not captured fails.
- The noise floor (the original against its own second capture) is 0 px; if it is not, the cause is fixed in the setup (data,
  clock, timing), never in a threshold.
- Each capture of the original shows what its row says (checked by opening the screenshots of the scout run and of the first
  port run); a state that shows the same empty or broken page on both sides is reported as not covered, not as a pass.
- The port: no `redux`, `@reduxjs/toolkit`, `react-redux`, `redux-saga` or `redux-injectors` import and none of these packages in
  its `package.json`; `zustand` 5 instead; React, styled-components, the router, i18n, react-scripts and every other dependency at
  the original's locked versions; the components' JSX unchanged except where they read or write state.
- Planted defects, written now (below), each goes into a fresh copy of the finished port, one at a time, judged on the desktop
  viewport with the whole flow; each recorded as caught or missed with the reason; an unchanged control copy must pass. The
  prediction column is written now too; a miss is reported as a miss.
- The proof that counts is the hosted run on `main`. The application passes with 26 of 26; otherwise it is recorded as failed.

Planted defects, fixed before the port (each a realistic Redux-to-Zustand mistake):

| Id | Defect | Rule it breaks | State expected to show it |
|---|---|---|---|
| latest-wins-dropped | the async action that replaces the saga sets the answer of every request it started, with no check that it is still the newest | `async.01` | repos-latest-wins |
| load-keeps-list | the action that replaces `loadRepos` sets `loading` but no longer empties the list and the error | `store.02` | repos-not-found, repos-empty, repos-server-error, repos-network-error, repos-username-empty, repos-loading |
| loading-not-reset | the error branch sets the error but leaves `loading` true | `store.02` | repos-not-found (indicator next to the error) |
| theme-not-saved | the theme action updates the store but the write to `localStorage` is dropped | `mw.02` | theme-after-reload, not-found-dark |
| selector-new-object | a component reads two fields with one selector that returns a new object, without `useShallow` | `select.02` | every state of the form (Zustand 5: "Maximum update depth exceeded") |
| mount-load-dropped | the effect that loads the initial username at mount is not ported | `async.05` | home |
| username-from-closure | the async action reads the username it was called with instead of the store's value after the delay | `async.03` | none expected: in this flow the value typed last and the value read after the delay are the same, so a miss is predicted |
| debounce-dropped | the 500 ms delay before the request is dropped | `async.02` | none expected: the final page is the same; only the number of requests differs, which is not compared, so a miss is predicted |

Rules for the port: written from this pack's files, the application's source, and the Redux, redux-saga and Zustand documentation
(each rule names its page). No coordinate, size, colour or text value is taken from the original's captures or from a judge's
output: the port keeps the original's components and styles and changes only state. The whole port is written before anything is
compared; the numbers of the first complete hosted run are kept as they are. Every place where the pack was wrong or silent is
logged in `PORT-LOG.md`. No change to a comparator, a tolerance, the flow, the mock or this state list after the port starts, except
as a dated amendment below.

## Not compared

- Behaviour that leaves no trace in the settled page: the number and order of requests (the debounce), Redux DevTools and
  Zustand's `devtools` middleware, intermediate renders, re-render counts (the proof sees the page, not how often React drew it).
- The language switch (i18next, not in the store), the system theme in a dark browser and a change of it after load (read once at
  load on both sides), hover, focus and active styles, CSS animations (switched off in captures, so the loading indicator is still),
  the document title, the links' targets, other browsers.
- The original's Jest tests and generators (`internals/`), the real GitHub API, server rendering, React Native.
- Everything listed as not exercised above: its rules are documentation-backed only.

## Amendments

<!-- Empty until the port starts. Each change after that: date, what changed, why. Never change a criterion to fit a result. -->
- 23 December 2026, the order said plainly (no state, criterion or defect changed by this entry). The scout run
  [51275530993](https://github.com/farisbasha/rewrite-anything/actions/runs/51275530993) (branch `zustand-pack/scout`, the original
  built in the port's place, with the flow and mock of this pull request) was dispatched before this file was written. This file was
  committed locally, in its own commit, before the first port file; the port was then written whole and its first hosted run and the
  planted-defect run were dispatched; the commits of this file and of the port were first pushed together, on the port's branch.
  The scout finished after that. This entry was written after reading the scout's results and the planted-defect run's table, whose
  control row (the unchanged port against the original, all 13 desktop states) passed; the port's own proof run had not been read.
  Scout result: 26 of 26, 0 differing pixels, noise floor 0 px. Opened: the element trees of the 13 desktop states of the original
  (each shows the text, list, input value and page background its row names; `repos-loading` has the 20 x 20 indicator right of the
  input and no list), the desktop screenshots of `home-light` (Light radio checked) and `home-dark` (Dark radio checked, dark page),
  and the phone screenshots of `repos-latest-wins` (anna, kettle-timer, moss-garden) and `repos-loading` (list cleared).
  Not shown by any capture: the element tree has no checked state for the theme radios, so a radio is compared only where it is on
  the captured screen (`home-light`, `home-dark`); in `home` and `theme-after-reload` the radios are below it, so "the System radio
  checked" and "the Dark radio checked" of those two rows are not compared (`theme-after-reload` still shows the dark page). On the
  desktop the form is below the first screen in `home` and `theme-after-reload` (input at y 1038 of 900), so there the six
  repositories are compared on the phone only; `home-dark` and `home-light`, scrolled to the radios, include them on both sizes. At the phone size the input is wider than the viewport, so the loading indicator
  of `repos-loading` is outside the captured area there; on the phone that state shows the cleared list only.
