---
name: rewrite-anything-jquery-to-vue
description: Port a jQuery page or application (DOM handlers, $.ajax, fades, plugins such as Bootstrap's carousel or modal) to Vue 3 with Vite and check every state, typed forms, faded panels and validation messages included, against the original in the same headless Chrome. Use when asked to migrate, rewrite or port a jQuery application, or some of its pages or widgets, to Vue.
---

# rewrite-anything pack: jQuery to Vue, checked in the same browser

Port each jQuery page to a Vue 3 app that renders the same DOM from `ref` state, then prove every state the flow reaches against the
original in the same headless Chrome. Same capture and compare loop as `packs/jquery-to-react/SKILL.md`; this file keeps what is
specific to Vue.

Status: experimental. The first application (a multi-page jQuery job board with `$.ajax` against a REST API and `fadeIn`/`fadeOut`
panels, MIT) is pre-registered in `proof/PREREG.md`; the pack's status comes from the proof ledger (`rwa ledger show jquery-to-vue`).

## Guardrails

- The rewrite-anything kernel (K1 to K10) applies: the proof decides, a person decides waivers.
- Do not edit the jQuery original, a tolerance or an ignore rule to get a pass.
- Keep the original's stylesheets, plugin stylesheets included, unchanged (`plugins.02`).
- Keep the original's pages as pages: one Vite entry per HTML file, mounted on `document.body` (`dom.02`, `dom.17`).
- Never use `v-html` to copy what jQuery did with HTML strings (`dom.16`).

## Method

1. **Inventory.** List the plugins, the handlers, the requests and the fades (`pre-port.01`, `pre-port.02`, `pre-port.05`). Name the
   `ref` that each piece of DOM-held state becomes (`pre-port.04`).
2. **Flow.** A state per page, plus a state for every handler a person can trigger: typed fields (`keys`), submitted and rejected
   forms, pages reached by a click or a redirect, faded-in panels. `"clock": "running"` when the page fades; `reset` when the API
   keeps what the flow writes.
3. **Scaffold** Vue 3 with Vite, TypeScript and `whitespace: 'preserve'` in the Vue plugin's compiler options (`dom.03`). Copy the
   original's `<head>` into each page's HTML.
4. **Port** each plugin by `plugins.01` to `plugins.08`, the handlers by `dom-and-events.md`, the panels by `fades.md`, the requests
   by `ajax.md`, the state by `state.md`.
5. **Check loop.** Capture the port with the same flow, compare with `--pixel` first and structure second, with noise floors. One
   cause per iteration (`harness/contrib/pack/5-fails.md`).
6. **Defects.** Plant defects, behaviour ones included, with an unchanged control copy. Write down what is not covered.

## Rules in this pack

Ids are short; the full id is `jquery-to-vue/<id>`. Cite them in your mapping rows.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (5) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (5) |
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (7) |
| [mappings/dom-and-events.md](mappings/dom-and-events.md) | port, fix | all | `dom.*` (22) |
| [mappings/ajax.md](mappings/ajax.md) | port, fix | all | `ajax.*` (9) |
| [mappings/fades.md](mappings/fades.md) | port, fix | all | `fade.*` (10) |
| [mappings/plugins.md](mappings/plugins.md) | port, fix | all | `plugins.*` (8), `carousel.*` (1), `modal.*` (1), `validation.*` (1) |
| [mappings/state.md](mappings/state.md) | port, fix | all | `state.*` (9) |

## What the check cannot see

A browser `alert()`, a file chooser, a download, hover and focus styles, the frames in the middle of a fade, and any behaviour the
flow does not script.
