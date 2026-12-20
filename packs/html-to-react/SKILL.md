---
name: rewrite-anything-html-to-react
description: Port a hand-written multi-page website (HTML files, one shared stylesheet set, plain JavaScript for menus, tabs, filters, forms and a gallery, no framework) to React with Vite and React Router, and check every page and every scripted state against the original in the same headless Chrome. Use when asked to migrate, rewrite or port a plain HTML, CSS and JavaScript site to React.
---

# rewrite-anything pack: HTML, CSS and JavaScript to React, checked in the same browser

Same capture and compare loop as `packs/vue-to-react/SKILL.md`; this file keeps what is specific to a site made of page files.

Status: one application, EduMaster (MIT, 16 page files), pre-registered in `proof/PREREG.md`. The rules were written from the
React, React Router, Vite, Lucide and MDN documentation and that site's source before its port; its port log corrects them. The
pack's status comes from the proof ledger (`rwa ledger show html-to-react`), not from this file.

## How to work

The rewrite-anything kernel (K1 to K10) applies: the proof decides, a person decides waivers.
Don't: edit the original, a tolerance or an ignore rule to get a pass (K2, K4).

## Method

1. Inventory the page files, the scripts each one loads and what each script changes (`pre-port.01` to `pre-port.04`).
2. Write a flow with the original's addresses: a state per page and per scripted behaviour (`pre-port.05`).
3. Capture the original twice at a phone and a desktop size, with `--console`, and open every capture (`pre-port.06`).
4. Scaffold React with Vite and React Router. Keep the stylesheets, images and fonts as they are (`assets-and-css.md`).
5. Build one layout from the copied header, menu and footer (`layout-and-components.md`), one route per page file at its old
   address (`pages-and-routes.md`), then port each page by `checklists/per-unit.md`; `snippets/html-to-jsx.mjs` converts a page's
   markup the way the browser parses it.
6. Turn every script into state and effects (`scripts-to-state.md`) and the forms by `forms.md`.
7. Capture the port with the same flow, compare with `--pixel` first and structure second, with noise floors.
8. Plant defects, behaviour ones included, with an unchanged control copy. Write down what is not covered.

## Rules in this pack

Ids are short; the full id is `html-to-react/<id>`. Cite them in your mapping rows. Every file below starts with front matter
(`when`, `level`, `check`, `evidence`) and every rule has an id; see `docs/rules/STYLE.md`.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (4) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (5) |
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (8) |
| [mappings/pages-and-routes.md](mappings/pages-and-routes.md) | port, fix | all | `route.*` (8) |
| [mappings/layout-and-components.md](mappings/layout-and-components.md) | port, fix | all | `layout.*` (8) |
| [mappings/scripts-to-state.md](mappings/scripts-to-state.md) | port, fix | all | `state.*` (11) |
| [mappings/forms.md](mappings/forms.md) | port, fix | all | `form.*` (7) |
| [mappings/assets-and-css.md](mappings/assets-and-css.md) | port, fix | all | `asset.*` (5) |

## What the check cannot see

Hover and focus styles, the browser's own validation bubble, history entries, scroll positions it does not script, the theme
that follows the system setting, and any behaviour the flow does not script.
