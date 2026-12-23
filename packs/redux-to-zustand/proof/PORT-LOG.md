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

## Turned into rules

- async.01: from entry 2
- async.02: from entry 2
- async.03: from entry 2
- store.02: from entry 3
- store.05: from entry 4
- mw.02: from entry 4
- pre-port.04: from entry 1

## Not turned into rules

- Entry 5 is about the capture driver's timing, recorded for the flow of this proof.
