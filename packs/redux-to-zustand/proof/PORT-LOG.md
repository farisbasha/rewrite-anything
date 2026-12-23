# Port log: redux-to-zustand

Written while preparing the pre-registration and, later, during the port. The first entries came before any port file.

## What I read

- This repository: AGENTS.md, the pack cards in harness/contrib/pack/ and pack-web.md, packs/wanted.yaml (redux-to-zustand),
  the proof folders and pre-registrations of packs/class-components-to-hooks and packs/styled-components-to-tailwind (same original,
  its build, mock and offline fonts), the web flow driver and capture settle logic (src/modes/app/drivers/web/flow.ts, capture.ts),
  the detector of React web apps (src/core/detect/detectors/react-web.ts).
- The original at 535c8544: package.json, src/index.tsx, src/store/, src/utils/@reduxjs/, src/utils/redux-injectors.ts,
  src/utils/request.ts, src/types/RootState.ts, src/styles/theme/ (slice, selectors, utils, ThemeProvider), and the GithubRepoForm
  and ThemeSwitch features (component, slice, saga, selectors, types).
- Upstream: the Zustand pages linked from mappings/README.md (create, updating state, flux-inspired practice, comparison, slices
  pattern, useShallow, shallow, migrating to v5, devtools, persist, immer, redux, combine, SSR and hydration, Next.js, testing,
  initialize state with props, how to reset state, practice with no store actions); react-redux `hooks.md` and `connect.md`;
  redux-saga `docs/API.md`; the redux-injectors README.

## Log

1. The wanted catalogue's sample is the RealWorld Conduit app: React 16.14 and `connect` in class components. Zustand 5's
   `peerDependencies` ask for React 18, and a class cannot call a hook, so the port would mix a React upgrade and a class rewrite
   into the proof. The React Boilerplate CRA template (React 18.2, RTK, a saga) was chosen instead; PREREG lists the candidates.
2. The saga is `takeLatest` + `delay(500)` + `select`: every keystroke dispatches `loadRepos`, the newest task waits, reads the
   username from the store, then fetches. Three behaviours a plain async function loses (cancellation, debounce, the moment of the
   read). Written down before the port as `async.01` to `async.03`; the flow's state `repos-latest-wins` and a slow mock user were
   added so cancellation leaves a trace in the page.
3. `loadRepos` clears `repositories` and `error` before the answer; the component draws the list first if it has rows, so a load that
   keeps the old list would hide every error. Written down as `store.02`; five error states start after the six repositories.
4. The theme's initial state reads `localStorage` (`selectedTheme`, a raw string) when the module loads, and the switch writes it
   before dispatching. Zustand's `persist` writes JSON with a version: a port that switches to it reads none of the saved values.
   Written down as `mw.02` and `store.05`; the states `theme-after-reload` and `not-found-dark` load the page again.
5. The capture waits for page timeouts of up to 5 s after each action (capture.ts, `TIMER_WAIT_MS`) but not for requests: the saga's
   500 ms delay is waited for, a pending request is not. So `very-slow-user` (30 s) is still loading when captured, and
   `slow-user` (2.5 s) answers during the 3.5 s wait of `repos-latest-wins`.

6. Port: the first build of the port failed ("Definition for rule 'react-hooks/exhaustive-deps' was not found", in
   `GithubRepoForm/index.tsx`, whose `eslint-disable` comment names the rule). The original's build reads its root `.eslintrc.js`
   (and `.prettierrc` through it), `.babel-plugin-macrosrc.js` (styled-components' `displayName`) and `.env.local` /
   `.env.production`; all of them were copied into `port/` unchanged. Rule: `pre-port.09`.
7. Port: the lockfile. The original's `yarn.lock` was installed with Yarn 1.22.22 (`--ignore-scripts`) after the Redux packages were
   removed from `package.json` and `zustand` 5.1.1 added. The diff against the original drops `@reduxjs/toolkit`, `react-redux`,
   `@types/react-redux`, `redux`, `redux-thunk`, `reselect`, `redux-saga` with its five `@redux-saga/*` packages, `redux-injectors`
   with three `typescript-*` helpers, and adds `zustand@5.1.1`; no other version moved. Rule: `pre-port.08`.
8. Port: TypeScript 4.6.4 (the original's) compiles Zustand 5.1.1's types (its migration page asks for 4.5 or later); the build
   passed on the first try after entry 6 (Fida's Mac, node 22.23.1, react-scripts 5.0.1).
9. Port: the theme slice became `useThemeStore` (`store.01`), its initial state still read from `localStorage` when the module loads
   (`store.05`); the selectors take the store's state; `selectTheme` returns one of the two theme objects of `themes.ts`, so it
   needs no memoisation (`select.03`). The selectors file imports the store's type with `import type`, so the selectors and the
   store do not import each other at run time. `ThemeSwitch` still writes `selectedTheme` itself before it calls the action
   (`mw.02`).
10. Port: the repository form's slice and saga became one store, `useGithubRepoFormStore`, with `loadRepos` as an async action: it
    sets every field the reducer set (`store.02`), waits 500 ms (`async.02`), reads the username with `get()` (`async.03`), and
    checks a module-level request number after each `await` (`async.01`); the five results are the saga's branches in its order
    (`async.04`). The URL line is kept as it was, so `build-port.sh` changes the same line as `build-original.sh`.
11. Port: `Provider`, `configureStore`, `store/`, `utils/@reduxjs/`, `utils/redux-injectors.ts`, `utils/types/` and `RootState`
    were removed; no selector needs the `|| initialState` fallback (`store.04`, `store.06`). The component's change handler calls
    `changeUsername` then `loadRepos`, as it dispatched both; the mount effect calls `loadRepos` (`async.05`).
12. Proof: the first hosted run of the port, 51277683970, passed 26 of 26 at 0 px (noise floor 0 px); nothing was changed after it.
    The planted-defect run 51277688737 caught 5 of the 7 it judged; the two misses (`username-from-closure`, `debounce-dropped`) were predicted in
    PREREG. `selector-new-object` (not judged: its page checks print `error`) crashed the page with React error #185 (maximum update depth), the loop the Zustand 5 migration page
    describes. Evidence for `select.02`, `async.01`, `store.02`, `mw.02`, `async.05`.

## Turned into rules

- async.01: from entry 2
- async.02: from entry 2
- async.03: from entry 2
- store.02: from entry 3
- store.05: from entry 4
- mw.02: from entry 4
- pre-port.04: from entry 1
- pre-port.09: from entry 6
- pre-port.08: from entry 7
- select.03: from entry 9
- store.04: from entry 11
- store.06: from entry 11
- async.05: from entry 11

## Not turned into rules

- Entry 8 is a fact about these versions, kept as evidence for `pre-port.04`.
- Entry 5 is about the capture driver's timing, recorded for the flow of this proof.
