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

## Turned into rules

- structure.06: from entry 1
- pre-port.04: from entry 1
- structure.02: from entry 2
- lifecycle.05: from entry 3

## Not turned into rules

- Entry 4 is about the capture tool and this flow, not about the pair.
