---
name: rewrite-anything-class-components-to-hooks
description: Port the class components of a React app to function components with hooks (lifecycles to effects, setState to useState, inheritance to props) and check every state against the original in the same headless Chrome. Use when asked to rewrite, migrate or convert React class components to hooks or function components.
---

# rewrite-anything pack: React class components to function components with hooks

Same capture and compare loop as `packs/vue-to-react/SKILL.md`; this file keeps what is specific to the class-to-hooks rewrite.

Status: one application ported, the RealWorld Conduit app in React + Redux (MIT), pre-registered in `proof/PREREG.md`. Its runs
and planted defects are in `proof/README.md`. The pack's status comes from the proof ledger
(`rwa ledger show class-components-to-hooks`), not from this file.

Requirements: Node 20+, Chrome or Chromium (`CHROME_BIN`), the original's own build tools. Run `npx rewrite-anything doctor`.

## How to work

The rewrite-anything kernel (K1 to K10) applies: the proof decides, a person decides waivers. This pair changes how components
are written and nothing else: keep React's version (if it has hooks), the store, `connect`, the router, the build and every
dependency of the lockfile (`pre-port.08`, `structure.04`). Port behaviour, bugs included (`per-unit.10`). Don't edit the
original, a tolerance or an ignore rule to get a pass (K2, K4).

If your `rwa` has the `next` command, run `rwa next`: it names the step and prints the rules of this pack for the unit you port.

## Guardrails

- A lifecycle method is not a dependency list: write down what each one reacted to (once, one prop, every parent render) before
  you choose the list (`lifecycle.04` to `lifecycle.07`). The "correct" list can change behaviour.
- `setState` merges, a `useState` setter replaces (`state.01`).
- State the class seeded from props before the first render is a lazy initializer, not an effect (`state.02`).
- Error boundaries and `getSnapshotBeforeUpdate` stay classes (`docs.04`, `docs.05`).
- No fetch or dispatch in a `useState` initializer or the component body (`docs.15`).

## Method

1. **Inventory.** `rwa detect` marks an app with class components (feature `class-components`). List every class, what it extends
   and its lifecycle methods (`pre-port.05`, `pre-port.06`); mark the ones that stay classes (`pre-port.07`).
2. **Build the original once** with its own lockfile and toolchain; capture every state twice (noise floor). A repository with
   no lockfile gets one committed next to the proof (see `examples/conduit/build-original.sh`).
3. **Check the React version** (`pre-port.04`, `structure.06`). Below 16.8, upgrade React alone and prove that first.
4. **Port one class at a time**, leaves first (`per-unit.05`): render-only classes (`structure.05`), then state
   (`mappings/state.md`), then pages with lifecycles (`mappings/lifecycle.md`), then subclasses (`structure.02`). Keep the JSX of
   `render()` as it is (`per-unit.06`).
5. **Check loop.** Capture the port, compare with the original's captures at both viewports, fix one cause per iteration. States
   that submit forms, sign in or navigate between two pages of one store slice are where effect order and dependency mistakes show
   (`lifecycle.08`, `done-when.05`).
6. **Report.** Keep the report and the captures with the port.

## Rules in this pack

Ids are short; the full id is `class-components-to-hooks/<id>`. Cite them in your mapping rows. Every file below starts with front
matter (`when`, `level`, `check`, `evidence`) and every rule has an id; see `docs/rules/STYLE.md`.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (8) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (10) |
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (5) |
| [mappings/lifecycle.md](mappings/lifecycle.md) | port, fix | lifecycles, effects | `lifecycle.*` (9) |
| [mappings/state.md](mappings/state.md) | port, fix | state | `state.*` (6) |
| [mappings/structure.md](mappings/structure.md) | port, fix | components, store | `structure.*` (6) |
| [mappings/not-exercised.md](mappings/not-exercised.md) | plan, port | refs, context, memo, error boundaries, StrictMode | `docs.*` (15, docs only) |
