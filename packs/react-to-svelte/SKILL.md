---
name: rewrite-anything-react-to-svelte
description: Port a React web application (function components with hooks, context providers, React Router with nested routes and route state, controlled forms, keyed lists, React-only component libraries) to Svelte 5 with runes and SvelteKit, and check every state against the original in the same headless Chrome. Use when asked to migrate, rewrite or port a React application to Svelte or SvelteKit.
---

# rewrite-anything pack: React to Svelte, checked in the same browser

Same capture and compare loop as `packs/vue-to-react/SKILL.md`; this file keeps what is specific to React and Svelte.

Status: one application, the React 19 + Vite RealWorld Conduit of TonyMckes (MIT), pre-registered in `proof/PREREG.md`. The rules
were written from the React, React Router, Svelte and SvelteKit documentation, the libraries' packages and that application's source
before its port; the port log corrects them. The pack's status comes from the proof ledger (`rwa ledger show react-to-svelte`), not
from this file.

## How to work

The rewrite-anything kernel (K1 to K10) applies: the proof decides, a person decides waivers.
Don't: edit the React original, a tolerance or an ignore rule to get a pass (K2, K4).

## Method

1. Inventory routes, contexts, custom hooks, effects and their dependency lists, forms and the React-only libraries (`pre-port.01`
   to `pre-port.03`).
2. Build the original once against an offline API (`pre-port.04`), reset the API's data before every capture run (`pre-port.05`).
3. Write a flow: a state per route branch, guard, form error and list update, signed out and signed in (`pre-port.06`).
4. Capture the original twice at a phone and a desktop size, with `--console`, and open every capture (`pre-port.07`).
5. Scaffold SvelteKit with `adapter-static` and the router type that keeps the original's addresses (`routing.01`). Load the
   original's CSS and third-party links unchanged.
6. Port routes by `routing.md`, hooks by `state-and-effects.md`, contexts by `context.md`, JSX by `templates.md`, React-only
   libraries by `libraries.md`.
7. Capture the port with the same flow, compare with `--pixel` first and structure second, with noise floors.
8. Plant defects, behaviour ones included, with an unchanged control copy. Write down what is not covered.

## Rules in this pack

Ids are short; the full id is `react-to-svelte/<id>`. Cite them in your mapping rows. Every file below starts with front matter
(`when`, `level`, `check`, `evidence`) and every rule has an id; see `docs/rules/STYLE.md`.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (6) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (6) |
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (7) |
| [mappings/routing.md](mappings/routing.md) | port, fix | all | `routing.*` (10) |
| [mappings/state-and-effects.md](mappings/state-and-effects.md) | port, fix | all | `state.*` (9) |
| [mappings/context.md](mappings/context.md) | port, fix | all | `context.*` (5) |
| [mappings/templates.md](mappings/templates.md) | port, fix | all | `tpl.*` (10) |
| [mappings/libraries.md](mappings/libraries.md) | port, fix | all | `lib.*` (3) |

## What the check cannot see

Link targets, the address bar, the document title, hover and focus styles, alerts and confirms (recorded, not compared), and any
behaviour the flow does not script.
