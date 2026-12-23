---
name: rewrite-anything-vue-options-to-composition
description: Port a Vue 3 Options API app to the Composition API with <script setup> one component at a time and check each state, including mixins turned into composables, watchers, injections and parent calls through template refs, against the original in the same headless Chrome. Use when asked to migrate, convert, rewrite or port Vue components from the Options API (data, computed, watch, methods, mixins) to the Composition API or <script setup>.
---

# rewrite-anything pack: Vue Options API to Composition API, checked in the same browser

Same capture and compare loop as `packs/vue-to-react/SKILL.md`; this file keeps what is specific to moving Vue components from the
Options API to `<script setup>`. The templates and styles stay; only the script block of each component changes.

Status: one application, Homer (Apache-2.0), pre-registered in `proof/PREREG.md` and ported (`examples/homer/port/`); hosted
preview results and planted defects in `proof/README.md`. The pack's status
comes from the proof ledger (`rwa ledger show vue-options-to-composition`), not from this file.

Requirements: Node 20+, Chrome or Chromium (`CHROME_BIN`), the original's own package manager. Run `npx rewrite-anything doctor`.

## How to work

The rewrite-anything kernel (K1 to K10) applies: the proof decides, a person decides waivers.
Don't: edit the original, change a template or a style "while you are there", move Vuex to Pinia or add TypeScript in the same
step, or add a tolerance or an ignore rule to get a pass (K2, K4). Each of those is its own step after the proof passes.

If your `rwa` has the `next` command, run `rwa next`: it names the step and prints the rules of this pack for the unit you port.

## Method

1. Read the lockfile (`pre-port.01`): a Vue 2 original takes `vue2-to-vue3` first. Build the original with its own toolchain.
2. Inventory (`pre-port.03` to `pre-port.06`): mixins and their users, refs a parent calls into, watchers with their options,
   `provide`/`inject` pairs, instance fields set outside `data`.
3. Write a flow file: one state per page, plus a state for every toggle, search, empty result and error path (`pre-port.07`).
4. Capture the original twice at a phone and a desktop size, with `--console`.
5. Port the mixins first, as composables (`mixin.*`), then the components leaves first, one per commit (`per-unit.*`):
   state (`state.*`), computed and watchers (`watch.*`), hooks (`life.*`), props, emits, refs and options (`comp.*`), injections
   (`inject.*`). Stores, router and global helpers stay as they are (`global.*`).
6. Capture the port with the same flow, compare with `--pixel` first and structure second, with noise floors.
7. Plant defects that only the Composition API can introduce: a destructured reactive value, a missing `.value`, a watcher without
   `immediate` or `deep`, a mixin order swapped, a child method not exposed. Confirm each check fails them. Write down what is not
   covered.

## Rules in this pack

Ids are short; the full id is `vue-options-to-composition/<id>`. Cite them in your mapping rows. Every file below starts with front
matter (`when`, `level`, `check`, `evidence`) and every rule has an id; see `docs/rules/STYLE.md`.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (4) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (5) |
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (7) |
| [mappings/state.md](mappings/state.md) | port, fix | all | `state.*` (7) |
| [mappings/computed-and-watch.md](mappings/computed-and-watch.md) | port, fix | all | `watch.*` (9) |
| [mappings/lifecycle.md](mappings/lifecycle.md) | port, fix | all | `life.*` (6) |
| [mappings/components.md](mappings/components.md) | port, fix | all | `comp.*` (11) |
| [mappings/mixins.md](mappings/mixins.md) | port, fix | all | `mixin.*` (9) |
| [mappings/provide-inject.md](mappings/provide-inject.md) | port, fix | all | `inject.*` (6) |
| [mappings/store-and-globals.md](mappings/store-and-globals.md) | port, fix | all | `global.*` (6), docs only |

## What the check cannot see

Hover and focus styles, anything below the first screen that no state scrolls to (each state is judged one screen high), timers under the frozen clock, `console.log` output, and any behaviour the flow does not
script. A watcher or a parent call that only runs after user input is invisible unless a flow state performs that input. A missing
`defineExpose` behind optional chaining (`$refs.x?.y()`) fails silently: only a state that depends on the call's effect shows it.
