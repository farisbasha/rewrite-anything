---
name: rewrite-anything-styled-components-to-tailwind
description: Port a React application styled with styled-components to Tailwind CSS and check every state, each theme included, against the original in the same headless Chrome. Use when asked to migrate, replace or remove styled-components (or CSS-in-JS before a move to React Server Components) in favour of Tailwind CSS utility classes.
---

# rewrite-anything pack: styled-components to Tailwind CSS, checked in the same browser

Same capture and compare loop as `packs/vue-to-react/SKILL.md`; this file keeps what is specific to styled-components and Tailwind.

Status: one application, the React Boilerplate CRA template (MIT), pre-registered in `proof/PREREG.md` and ported to Tailwind CSS
3.4; its hosted preview passed 24 of 24 (`proof/README.md`). The pack's status comes from the proof ledger
(`rwa ledger show styled-components-to-tailwind`), not from this file.

Requirements: Node 20+, Chrome or Chromium (`CHROME_BIN`), the original's own build tools. Run `npx rewrite-anything doctor`.

## How to work

The rewrite-anything kernel (K1 to K10) applies: the proof decides, a person decides waivers.
This is a styling migration: keep the components, their elements and props, the state and the bundler as they are, and change only
how each element gets its styles. Don't edit the original, a tolerance or an ignore rule to get a pass (K2, K4).

If your `rwa` has the `next` command, run `rwa next`: it names the step and prints the rules of this pack for the unit you port.

## Method

1. List every file that imports styled-components and what it uses (`pre-port.04`), the theme objects and where the chosen theme
   lives (`pre-port.05`), and the global CSS and its order (`pre-port.06`). Build the original with its own lockfile (`pre-port.01`).
2. Write a flow file: one state per route, per theme and per prop value that changes a style (`pre-port.07`). Capture the original
   twice at a phone and a desktop size, with `--console`.
3. Add Tailwind to the same toolchain (`build.01`, `build.02`), switch Preflight off when the original has its own reset
   (`cascade.01`), and import the reset before the Tailwind layers (`cascade.02`).
4. Move the theme to CSS variables, one set per theme, switched by one class on `<html>` (`theme.01` to `theme.05`), the global
   styles to `@layer base` (`theme.06`) and the keyframes to the config (`theme.07`).
5. Port one component at a time: same element, every declaration as a class with the original's exact value (`style.*`); nested and
   component selectors become classes on the element they reach (`style.05`, `style.06`); props pick complete class strings
   (`style.08`). Watch conflicts that the injection order used to settle (`cascade.03`, `cascade.04`).
6. Remove styled-components, its macro, types and test helpers once no file imports it (`build.03`, `build.04`, `done-when.04`).
7. Capture the port with the same flow, compare with `--pixel` first and structure second, with noise floors.
8. Seed defects of this migration (a rounded value, a lost nested selector, a theme variable missing in one theme, Preflight left
   on), and confirm each check fails them. Write down what is not covered.

## Rules in this pack

Ids are short; the full id is `styled-components-to-tailwind/<id>`. Cite them in your mapping rows. Every file below starts with front matter
(`when`, `level`, `check`, `evidence`) and every rule has an id; see `docs/rules/STYLE.md`.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (5) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (8) |
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (7) |
| [mappings/styles.md](mappings/styles.md) | port, fix | styles | `style.*` (13) |
| [mappings/theme.md](mappings/theme.md) | scaffold, port, fix | theme | `theme.*` (8) |
| [mappings/cascade.md](mappings/cascade.md) | scaffold, port, fix | cascade | `cascade.*` (5) |
| [mappings/build.md](mappings/build.md) | scaffold, port | build | `build.*` (8) |
| [mappings/not-exercised.md](mappings/not-exercised.md) | plan, port | all | `docs.*` (5), docs only |

## What the check cannot see

Hover, focus and active styles, CSS animations and transitions (switched off in captures), a change of the system colour scheme
after the page loaded, server rendering, the pixels below the first screen of a state that does not scroll there (structure only),
and any behaviour the flow does not script.
