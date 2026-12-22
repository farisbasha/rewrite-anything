# Port log: class-components-to-hooks

Written while porting, not after. Each time the original surprised me, the pack was silent or wrong, or a proof run found a
difference, one entry. Entries that will happen again become rules (card `harness/contrib/pack/3-port.md`).

## What I read

- The original at ee72eba4: every file of `src/` (30 files), `package.json`, `public/index.html`.
- This repository: `harness/contrib/pack.md` and its step cards, `pack-web.md`, `docs/web-proofs.md`, the Conduit proofs of
  `packs/angularjs-to-react` (same API and stylesheet), `packs/react-to-svelte` and `packs/cra-to-vite` (layout, mutants), the web
  capture driver (`src/modes/app/drivers/web/flow.ts`, `capture.ts`).
- Upstream: https://react.dev/reference/react/Component, https://react.dev/reference/react/useState,
  https://react.dev/reference/react/useEffect, https://react.dev/reference/react/createRef,
  https://legacy.reactjs.org/docs/hooks-faq.html, https://legacy.reactjs.org/docs/hooks-intro.html,
  https://redux.js.org/react-redux/api/hooks.

## Log

<!-- One line each: what happened, the evidence (a file, a finding, a run), what you did. -->

- 1. Before the port: the repository has no lockfile; `^16.3.0` resolves to React 16.14.0 today, which has hooks. Both sides will
  use one committed lockfile (`examples/conduit/package-lock.original.json`), so the port needs no version change. Rules:
  `structure.06`, `pre-port.04`.
- 2. Before the port: `ProfileFavorites extends Profile` and overrides `componentWillMount` and `renderTabs`; a function component
  cannot be extended. Rule: `structure.02`.
- 3. Before the port: SettingsForm's `componentWillReceiveProps` copies `currentUser` into the form on every re-render of its parent.
  I expected the submit to reset the typed username; the original's capture of `settings-error` (scout run 51156152831) shows it
  still empty. From the reducers: `ASYNC_START` already set `settings.inProgress` to true at sign-in, so the submit leaves Settings'
  mapped props shallow-equal and `connect` does not re-render it; the error then clears the user, and the method copies nothing.
  The pre-registered row says so. Rule: `lifecycle.05` (the method's semantics; this flow does not reach a reset).
- 4. Before the port: the flow's `keys` step into the editor's tag field, then Enter, showed no tag pill in the original's capture
  (scout run 51156152831); `type` then Enter typed the text but added no pill either (run 51160363664). Cause not found; the Enter
  step is out of the flow and the `onKeyUp` handler is under "Not compared".

- 5. Port: a small throwaway script did the mechanical part (class header to function, `this.props.x` to `props.x`, dedent);
  every lifecycle method and every `setState` was then rewritten by hand, file by file; Header and ListErrors (only `render()`) first. Rules:
  `structure.05`, `structure.01` (constructor-bound handlers became closures in the body).
- 6. Port: `ProfileFavorites extends Profile` overrides `componentWillMount` and `renderTabs`; the two overridden parts became props
  of Profile (`load`, `Tabs`) with Profile's own as defaults, the render helpers became small components. Evidence:
  `examples/conduit/port/src/components/Profile.js`, `ProfileFavorites.js`. Rules: `structure.03`, `pre-port.05`.
- 7. Port: every page loads in `componentWillMount` and unloads in `componentWillUnmount` through Redux actions. Ported as one effect
  with `[]` and the unload as cleanup. The first render now comes before the load: each page already returned `null` or
  "Loading..." without data, so the settled page is the same. Evidence: `Home/index.js`, `Article/index.js`, `Editor.js`. Rules:
  `lifecycle.01`, `lifecycle.02`, `lifecycle.03`.
- 8. Port: App redirects in `componentWillReceiveProps` when `redirectTo` is set; an effect on `[redirectTo]` does the same.
  Evidence: `App.js`; states `home-signed-in`, `logout`. Rule: `lifecycle.04`.
- 9. Port: Profile and Article read the route parameter once, at mount; kept with `[]`, not `[username]`. Evidence: `Profile.js`.
  Rule: `lifecycle.07`.
- 10. Port: Editor's `componentWillReceiveProps` loads `this.props.match.params.slug`, the previous slug (a bug). Kept with a ref
  holding the previous value. Evidence: `Editor.js`. Rules: `lifecycle.06`, `per-unit.10`.
- 11. Port: SettingsForm merges one field per `setState` and seeds its state from props in `componentWillMount`. Ported as a lazy
  `useState` initializer and an updater that spreads the previous state; its `componentWillReceiveProps` as an effect on
  `[props]` that skips the mount (entry 3). Settings' button reads a state key the form never has: kept. Evidence:
  `Settings.js`; state `settings-filled`. Rules: `state.01`, `state.02`, `state.05`, `state.06`.
- 12. Port: CommentInput posts `this.state.body`, then empties it. Ported with a plain variable read before the setter. Evidence:
  `Article/CommentInput.js`; state `article-comment`. Rules: `state.03`, `state.04`.
- 13. Port: hooks cannot follow the early `return null` the class `render()` had (Article, Profile); every hook moved above it.
  Rules: `lifecycle.09`, `per-unit.07`.
- 14. Port: moving between two pages flips the order of load and unload (the new page's `componentWillMount` ran before the old
  page's `componentWillUnmount`; an effect cleanup runs before the new effect). Both loads are asynchronous here, so the settled
  page is the same. Evidence: states `article-from-list`, `profile-tab-switch`. Rules: `lifecycle.08`, `done-when.05`.
- 15. Port: `connect` stays (react-redux 5 has no hooks; `useSelector` came in 7.1). Rule: `structure.04`.
- 16. Port: CRA 1 under `CI=true` turns lint warnings into errors: an unknown `eslint-disable` rule name or an unused name fails
  the build. Two planted defects first failed to build for that reason (run 51165134389) and were rewritten to keep every name used.

## Turned into rules

- structure.06: from entry 1
- pre-port.04: from entry 1
- structure.02: from entry 2
- lifecycle.05: from entry 3
- structure.05: from entry 5
- structure.01: from entry 5
- structure.03: from entry 6
- pre-port.05: from entry 6
- lifecycle.01: from entry 7
- lifecycle.02: from entry 7
- lifecycle.03: from entry 7
- lifecycle.04: from entry 8
- lifecycle.07: from entry 9
- lifecycle.06: from entry 10
- per-unit.10: from entry 10
- state.01: from entry 11
- state.02: from entry 11
- state.05: from entry 11
- state.06: from entry 11
- state.03: from entry 12
- state.04: from entry 12
- lifecycle.09: from entry 13
- per-unit.07: from entry 13
- lifecycle.08: from entry 14
- done-when.05: from entry 14
- structure.04: from entry 15

## Not turned into rules

- Entry 4 is about the capture tool and this flow, not about the pair.
- Entry 16 is about react-scripts 1 and the proof's mutants, not about class components.
