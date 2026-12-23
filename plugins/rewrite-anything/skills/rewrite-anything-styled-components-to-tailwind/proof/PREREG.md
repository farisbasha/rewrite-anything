# Pre-registration: styled-components-to-tailwind

Written 23 December 2026. The original was built (Fida's Mac, and on GitHub-hosted runners) and captured on GitHub-hosted runners
(A/A run [51202500127](https://github.com/farisbasha/rewrite-anything/actions/runs/51202500127), below) to choose the states and
to check that each one is reached. No capture was made on the owner's machine (no Chrome there for lanes).

Order, said plainly: the draft of this file, with the states, the pass criteria and the planted defects, was committed on a work
branch (`d048f0f8`, branch `wip/styled-components-to-tailwind`) in the commit before the first port file (`b54f9247`); both commits
carry the same timestamp, so their order is the only evidence. That port draft was built but never captured or compared. This file was completed from that draft and
the A/A run alone: the states table, the noise floor and the state of one planted defect were filled in, no criterion was changed,
and the port draft was not opened while doing it. Later, after the port draft had been read to write the planted-defect script,
three sentences of this file were corrected in wording only (this paragraph, the `home` row and the A/A row); no state, criterion
or defect changed. The port comes in its own pull request after this one.

Why this pair: styled-components injects styles at runtime from React context, so under React Server Components every styled
component must be a client component and server rendering needs a style registry; Tailwind CSS writes a static stylesheet at build
time. A port looks mechanical, but every style changes form: theme objects read through `ThemeProvider`, values computed from props
and from the theme, nested and component selectors, `createGlobalStyle`, `keyframes`, the `as` prop, and the order in which injected
styles used to win over the global CSS.

## Application

- Repository: https://github.com/react-boilerplate/react-boilerplate-cra-template
- Commit: 535c85448e4fba15a3099dcd079fabf554050329
- Licence: MIT, `LICENSE` at that commit (copyright 2019 Maximilian Stoiber)
- What it is and who uses it: the official React Boilerplate template for Create React App (`cra-template-rb` on npm, about 1,800
  stars), a starting point for React applications: TypeScript 4.6, Redux Toolkit with injected reducers and sagas, React Router 6,
  react-i18next, and styled-components 5.3.5 through `styled-components/macro`, with a light and a dark theme switched at runtime.
  Its one page is a feature tour with three working widgets (a GitHub repository search, a theme switch, a language switch) and a
  404 page; it is chosen for the styled-components APIs it uses, which are the ones a migration has to change.
- Size: 30 source files import styled-components (about 2,050 lines of TypeScript under `src/` without tests), 2 routes, 12 states compared.
- Candidates you looked at and why you did not use them:
  - react-boilerplate/react-boilerplate (MIT, about 29,000 stars, `d19099af`): styled-components 4 with `keyframes`, `css` and
    `styled(X)`, but no `ThemeProvider`, no theme or dark mode and no props-driven styles; React 16.8 and webpack 4. Kept as a
    second-application candidate for the parts it shares.
  - GitHub searches for "realworld styled-components", "conduit styled-components" and "styled-components react app" found only
    personal exercises without a licence or with fewer than five stars. None was built or ported.

| styled-components API | Where in the original |
|---|---|
| `ThemeProvider` with a light and a dark theme object, the choice in Redux and `localStorage`, `system` from `matchMedia` at load | `src/styles/theme/` |
| `createGlobalStyle` with a theme value (body background), after `sanitize.css` | `src/styles/global-styles.ts`, `src/index.tsx` |
| `keyframes` (rotate, dash) with a theme colour and a props-driven size (`small`) | `src/app/components/LoadingIndicator/index.tsx` |
| Sibling and pseudo-element chains (`input:checked + label::before/::after`), a colour computed from the theme with a regex | `src/app/components/Radio/index.tsx` |
| Component selectors (`${FormLabel}`, `${Input}`, `${TextButton}`) and nested element selectors (`.icon`, `span`, `a`, `.radio`) | `ThemeSwitch`, `LanguageSwitch`, `GithubRepoForm`, `NavBar`, `RepoItem`, `NotFoundPage` |
| `as="h2"`, `styled(RouterLink)`, `&:hover`, `&:active`, `&:nth-child(odd)`, a computed width (`${100 / 3}%`) | `Features`, `Link`, `A`, `Nav`, `RepoItem`, `GithubRepoForm` |
| **Not exercised** | `.attrs`, transient props, `css` helper in components, `useTheme`/`withTheme`, the `media` helper (defined, never used in a component), server rendering (`ServerStyleSheet`) |

## Proof kind and setup

- Kind: web (card `harness/contrib/pack-web.md`), folder [examples/react-boilerplate-cra](../examples/react-boilerplate-cra/).
- The original is built with its own toolchain: its `yarn.lock` with Yarn 1.22.22 (install scripts off) and react-scripts 5.0.1
  under node 22, `CI=false` ([build-original.sh](../examples/react-boilerplate-cra/build-original.sh)).
- **One line of the checkout changes**, on both sides: the GitHub API address in the repository form's saga points at the offline
  mock. **One address of the built `index.html` changes**, on both sides: the Google Fonts stylesheet (Inter) is served from a local
  copy ([offline/](../examples/react-boilerplate-cra/offline/README.md)).
- API: [mock-api/server.mjs](../examples/react-boilerplate-cra/mock-api/server.mjs) answers `GET /users/:username/repos` with one
  answer per username, so every branch of the saga's error handling is reached (200 with six repositories, 200 empty, 404, 500, and an
  answer without a CORS header that makes `fetch` reject). **Our own data** (invented names and star counts). Nothing is written.
- Clock: frozen at the default, 2 March 2026 (no date is shown). The language detector reads the browser's `en-US`.
- Headless Chrome, phone 384 x 762 (`galaxy-a22-5g`) and desktop 1280 x 900, `prefers-color-scheme: light`, `pageChecks.console` on.
  No photograph, no third-party logo in any state beyond the application's own icons.

## What will be compared

[examples/react-boilerplate-cra/flow.json](../examples/react-boilerplate-cra/flow.json), 12 states, 24 results. Every state
starts from a fresh page load and an empty `localStorage`.

| Id | State | How it is reached | Why it matters |
|---|---|---|---|
| home | page load, system theme (light in the capture browser): nav bar, masthead, the features, the six repositories of the mock | `/`, wait 1.5 s | `ThemeProvider` light theme, `createGlobalStyle`, component and nested selectors, `as="h2"`, `odd:` rows; the System theme radio checked, no language radio checked (the language detector reads `en-US`) |
| home-dark | the dark theme | `/`, click the label of "Dark" | every theme value through `ThemeProvider` and the body background of `createGlobalStyle`; the checked radio's `::before`/`::after` |
| home-light | the light theme chosen by hand | `/`, click the label of "Light" | same colours as `home`, the Light radio checked |
| home-de | German | `/`, click the label of "Deutsch" | four translated features, longer texts in the same styles, the Deutsch radio checked |
| repos-not-found | 404 from the mock | type `nobody-here`, blur | "There is no such user" and its emoji in the error text style |
| repos-empty | 200 with an empty list | type `no-repos-user`, blur | "User has no repository" and its emoji |
| repos-server-error | 500 from the mock | type `server-down`, blur | "An error has occurred!" |
| repos-network-error | an answer without a CORS header, `fetch` rejects | type `no-cors-user`, blur | the rate-limit text; Chrome's CORS console error on both sides |
| repos-username-empty | the field emptied | type nothing, blur | "Type any Github username" |
| not-found | the catch-all route by address | `/no-such-page` | nav bar, the "4 (emoji) 4" title with the nested `span` size, "Page not found." |
| not-found-link | the catch-all route by a client-side link | `/`, tap `/NotFound` | React Router navigation, same page as `not-found` |
| not-found-dark | the theme kept across a page load | `/`, click "Dark", then load `/no-such-page` | the theme read back from `localStorage` into the initial state |

The radios are reached by clicking their labels: the original's inputs are 0 x 0 and transparent, the label draws the radio.

### A/A run (the original against itself, before the port)

| Run | Where | Result | What it showed |
|---|---|---|---|
| web [51202500127](https://github.com/farisbasha/rewrite-anything/actions/runs/51202500127) | hosted, branch `sc/aa` (its `build-port.sh` builds the original a second time; not merged) | **pass, 24 of 24**, noise floor 0 px in every state at both viewports, structure and console pass | the original builds on runners from its `yarn.lock`. Looked at the element trees and captures: `home` lists the six repositories of the mock, `home-dark` is dark with the Dark radio checked, `home-light` has the Light radio checked, `not-found-dark` is dark, `home-de` shows the German texts, each `repos-*` state shows its own message, both `not-found` states show the 404 page |

Every run of this proof measures the floor again from its own two captures of the original. A non-zero floor is reported, not tuned
away.

## Pass criteria

- Every state at both viewports (24 results) passes structure at the default same-browser tolerances, replica at the original's
  own noise floor (0 px if it stays clean) and the console check; no waiver, no ignore rule, no hand-typed tolerance; a state that is
  not captured fails.
- The port: Tailwind CSS 3.4 in the same Create React App 5 build, no `styled-components` import and no `styled-components` package
  left (`done-when.04`); React, Redux, the router, i18n and every other dependency at the original's locked versions; the DOM of
  every component unchanged except its `class` attributes. Values come from the original's template literals.
- At least ten planted defects, written now (below), each caught or missed with a reason, plus an unchanged control copy that must
  pass.
- The proof that counts is the hosted run on `main`. The application passes with 24 of 24; otherwise it is recorded as failed.

Planted defects, fixed before the port (each goes into a fresh copy of the finished port, one at a time):

| Id | Defect | State expected to show it |
|---|---|---|
| preflight-on | Tailwind's Preflight left on next to `sanitize.css` | home |
| title-text-3xl | the `Title` size written as `text-3xl` (1.875rem with its own line height) instead of `text-[32px]` | home |
| as-prop-dropped | the Features title rendered as `h1` (the `as="h2"` lost) | home |
| nav-icon-margin | the nav items lose the nested `.icon { margin-right: 0.25rem }` | home |
| label-margin-global | the ThemeSwitch label margin (`0.625rem`) put on every `FormLabel` instead of the one inside the switch | home |
| odd-rows-even | the repository rows striped with `even:` instead of `odd:` | home |
| radio-padding-rounded | the radio label's `padding-left: 1.375rem` rounded to `pl-5` (1.25rem) | home-light |
| radio-dot-no-content | the checked radio's `::after` without `content-['']` (no dot) | home-light |
| dark-class-missing | the theme switch updates the state but never sets the `dark` class on `<html>` | home-dark |
| dark-variant-row | `--background-variant` missing from the dark theme variables | home-dark |
| body-bg-fixed | the body background in `@layer base` fixed to the light value | home-dark |
| theme-not-restored | the theme saved in `localStorage` is not read back at load | not-found-dark |
| error-text-secondary | the repository error text uses the secondary text colour | repos-not-found |
| notfound-span-size | the 404 title's nested `span { font-size: 3.125rem }` lost | not-found |

Rules for the port: written from this pack's files, the application's source, the Tailwind CSS v3 and styled-components
documentation, and the DOM the built original renders. No coordinate, size, colour or text value is taken from the original's
captures or from a judge's output: every value comes from the original's template literals and theme objects. The whole port is
written before anything is compared; the numbers of the first complete hosted run are kept as they are. Every place where the pack was
wrong or silent is logged in `PORT-LOG.md`. No change to a comparator, a tolerance, the flow, the mock or this state list after the port
starts, except as a dated amendment below.

## Not compared

Hover, focus and active styles (the radio's hover border and focus ring, the nav links' opacity), CSS animations (the loading
indicator spins only while a request runs; animations are switched off in captures), the system theme in a dark browser and a change
of the system theme after load, the documentation and GitHub links' targets, the document title and meta tags, the favicon and
manifest, the dev server, the original's Jest tests and its generators (`internals/`), the real GitHub API, other browsers.

## Amendments

<!-- Empty until the port starts. Each change after that: date, what changed, why. Never change a criterion to fit a result. -->
