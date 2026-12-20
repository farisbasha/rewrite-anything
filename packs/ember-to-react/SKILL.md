---
name: rewrite-anything-ember-to-react
description: Port an Ember.js application (nested routes with model hooks and redirects, Ember Data with a custom adapter and serializer, services, helpers, classic and addon components) to React function components with React Router loaders and a small data layer, and check every state against the original in the same headless Chrome. Use when asked to migrate, rewrite or port an Ember.js application to React.
---

# rewrite-anything pack: Ember.js to React, checked in the same browser

Same capture and compare loop as `packs/vue-to-react/SKILL.md`; this file keeps what is specific to Ember.

Status: one application, the Ember API documentation viewer (MIT), pre-registered in `proof/PREREG.md` and ported in `examples/api-docs/port`. The rules were written from
the Ember, Ember Data and React Router documentation, the addons' source and that application's source before its port; the port
log corrects them. The pack's status comes from the proof ledger (`rwa ledger show ember-to-react`), not from this file.

## How to work

The rewrite-anything kernel (K1 to K10) applies: the proof decides, a person decides waivers.
Don't: edit the Ember original, a tolerance or an ignore rule to get a pass (K2, K4).

## Method

1. Inventory routes and their hooks, models, the adapter and serializer, services, helpers and addon components (`pre-port.01` to
   `pre-port.03`).
2. Build the original with no network in the build (`pre-port.04`) and serve the same data to both sides (`pre-port.05`).
3. Write a flow: a state per route branch, query parameter and toggle, the phone layout included (`pre-port.06`).
4. Capture the original twice at a phone and a desktop size, with `--console`, and open every capture (`pre-port.07`).
5. Scaffold React with Vite and React Router's data router. Load the original's built CSS unchanged and the same fonts.
6. Port the router by `routes-and-loaders.md`, the store by `data-layer.md`, services and controllers by `services-and-state.md`,
   templates by `templates-and-helpers.md`, addon components by `addons.md`.
7. Capture the port with the same flow, compare with `--pixel` first and structure second, with noise floors.
8. Plant defects, behaviour ones included, with an unchanged control copy. Write down what is not covered.

## Rules in this pack

Ids are short; the full id is `ember-to-react/<id>`. Cite them in your mapping rows. Every file below starts with front matter
(`when`, `level`, `check`, `evidence`) and every rule has an id; see `docs/rules/STYLE.md`.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (5) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (5) |
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (7) |
| [mappings/routes-and-loaders.md](mappings/routes-and-loaders.md) | port, fix | all | `routing.*` (11) |
| [mappings/data-layer.md](mappings/data-layer.md) | port, fix | all | `data.*` (8) |
| [mappings/services-and-state.md](mappings/services-and-state.md) | port, fix | all | `state.*` (7) |
| [mappings/templates-and-helpers.md](mappings/templates-and-helpers.md) | port, fix | all | `tpl.*` (12) |
| [mappings/addons.md](mappings/addons.md) | port, fix | all | `addon.*` (7) |

## What the check cannot see

Link targets, the address bar, the document title, hover and focus styles, search results from a hosted service, and any behaviour
the flow does not script.
