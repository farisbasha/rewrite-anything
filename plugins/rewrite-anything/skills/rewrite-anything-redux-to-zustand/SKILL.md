---
name: rewrite-anything-redux-to-zustand
description: Port the Redux state of a React app (slices, reducers, selectors, sagas or thunks, middleware) to Zustand stores and check every state against the original in the same headless Chrome. Use when asked to rewrite, migrate or replace Redux or Redux Toolkit with Zustand.
---

# rewrite-anything pack: Redux to Zustand

Same capture and compare loop as `packs/vue-to-react/SKILL.md`; this file keeps what is specific to the Redux-to-Zustand rewrite.

Status: one application ported, the React Boilerplate CRA template (Redux Toolkit, redux-saga, redux-injectors, MIT), pre-registered
in `proof/PREREG.md`. Its runs and planted defects are in `proof/README.md`. The pack's status comes from the proof ledger (`rwa ledger show redux-to-zustand`),
not from this file.

Requirements: Node 20+, Chrome or Chromium (`CHROME_BIN`), the original's own build tools, React 18 or later. Run `npx rewrite-anything doctor`.

## How to work

The rewrite-anything kernel (K1 to K10) applies: the proof decides, a person decides waivers. This pair changes how state is held
and nothing else: keep React, the components' JSX and styles, the router, the build and every other dependency of the lockfile
(`pre-port.08`, `per-unit.08`). Port behaviour, bugs included. Don't edit the original, a tolerance or an ignore rule to get a pass
(K2, K4).

If your `rwa` has the `next` command, run `rwa next`: it names the step and prints the rules of this pack for the unit you port.

## Guardrails

- A reducer is a specification: every field it sets or resets is set by the action that replaces it (`store.02`).
- `takeLatest` cancels; a plain async function does not. Check that the call is still the newest after every `await` (`async.01`).
- Zustand 5 loops on a selector that returns a new object or array: `useShallow`, or one call per field (`select.02`).
- Keep storage formats: `persist` writes JSON with a version, not the raw value the original wrote (`mw.02`).
- Values the original read when a module loaded are still read then (`store.05`); under server rendering, after hydration (`docs.05`).

## Method

1. **Inventory.** `rwa detect` marks an app with Redux (feature `redux`). List slices and what each reducer resets (`pre-port.05`),
   sagas and thunks with their cancellation and timing (`pre-port.06`), storage and load-time reads (`pre-port.07`).
2. **Build the original once** with its own lockfile and toolchain; capture every state twice (noise floor).
3. **Check the React version** (`pre-port.04`).
4. **Port one slice at a time** (`per-unit.05`): the store (`mappings/store.md`), its selectors (`mappings/selectors.md`), its async
   work (`mappings/async.md`), its middleware (`mappings/middleware.md`), then the components that use it. Remove Redux last
   (`done-when.04`).
5. **Check loop.** Capture the port, compare with the original's captures at both viewports, fix one cause per iteration. States
   that start two requests, reload after a change or show an error after a list are where the port differs (`done-when.05`).
6. **Report.** Keep the report and the captures with the port.

## Rules in this pack

Ids are short; the full id is `redux-to-zustand/<id>`. Cite them in your mapping rows. Every file below starts with front matter
(`when`, `level`, `check`, `evidence`) and every rule has an id; see `docs/rules/STYLE.md`.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (9) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (8) |
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (5) |
| [mappings/store.md](mappings/store.md) | port, fix | store, reducers | `store.*` (7) |
| [mappings/selectors.md](mappings/selectors.md) | port, fix | selectors, equality | `select.*` (5) |
| [mappings/async.md](mappings/async.md) | port, fix | sagas, thunks | `async.*` (7) |
| [mappings/middleware.md](mappings/middleware.md) | port, fix | devtools, persistence, Immer | `mw.*` (5) |
| [mappings/not-exercised.md](mappings/not-exercised.md) | plan, port | connect, combineReducers, SSR, testing | `docs.*` (7, docs only) |
