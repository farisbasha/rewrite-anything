---
name: rewrite-anything-remix-to-react-router7
description: Upgrade a Remix 2 app to React Router 7 framework mode (classic compiler or Remix Vite to the React Router Vite plugin, @remix-run imports to react-router, json() to data() or plain objects, routes.ts with flatRoutes, ServerRouter and HydratedRouter) and check every page against the original in the same headless Chrome, server rendering included. Use when asked to migrate, upgrade or port a Remix app to React Router 7 or React Router v7 framework mode.
---

# rewrite-anything pack: Remix 2 to React Router 7 (framework mode)

Same capture and compare loop as `packs/vue-to-react/SKILL.md`; this file keeps what is specific to the Remix to React Router 7
upgrade, the path the Remix team documents (https://reactrouter.com/upgrading/remix).

Status: one application pre-registered, the Remix Indie Stack (MIT), in `proof/PREREG.md`; its port and runs come next. The pack's
status comes from the proof ledger (`rwa ledger show remix-to-react-router7`), not from this file.

Requirements: Node 20+ (React Router 7's minimum), Chrome or Chromium (`CHROME_BIN`), the original's own build tools. Run
`npx rewrite-anything doctor`.

## How to work

The rewrite-anything kernel (K1 to K10) applies: the proof decides, a person decides waivers. This pair moves the framework and
nothing else: React, the database layer, the styles and every other dependency of the lockfile stay (`imports.06`). Keep the route
files, their names and their JSX (`per-unit.06`). Don't edit the original, a tolerance or an ignore rule to get a pass (K2, K4).

If your `rwa` has the `next` command, run `rwa next`: it names the step and prints the rules of this pack for the unit you port.

## Guardrails

- An application on the classic compiler moves to Vite first (`build.01` to `build.09`): the upgrade guide starts from Remix Vite.
- React Router 7 behaves as if every Remix v3 future flag were on: read `mappings/flags.md` against the code even if you never turn
  a flag on (`flags.01`).
- `json(x, { status: 400 })` becomes `data(x, { status: 400 })`, never a bare object (`data.02`); the page looks the same, the
  status does not.
- CSS used in `links` needs `?url` under Vite (`build.06`): without it the page is unstyled.
- Route ids and the root route's `useMatches` data must keep their names (`routes.02`).
- Compare server rendering too: list the pages that render on the server in `pageChecks.withoutJavaScript` (`done-when.04`).

## Method

1. **Inventory.** `rwa detect` names a Remix application (`remix`, feature `remix-classic` or `remix-vite`). List the route files
   and what each exports, the `future` flags, the strings that name routes (`pre-port.04` to `pre-port.08`).
2. **Build the original once** with its own lockfile (commit one if the repository has none, `pre-port.05`), on one database per
   side that a reset script puts back before each capture run (`pre-port.03`). Capture every state twice (noise floor).
3. **Scaffold the change in the guide's order** (`per-unit.05`): build and config (`mappings/build.md`), packages and imports
   (`mappings/imports.md`), `app/routes.ts` (`mappings/routes.md`), entry files (`mappings/entries.md`), then each route module's
   loaders and actions (`mappings/data.md`).
4. **Check loop.** Capture the port, compare with the original's captures at both viewports, fix one cause per iteration. States
   that post a form with errors, redirect after a sign-in or a save, or throw a 404 are where a lost status or redirect shows
   (`done-when.05`).
5. **Report.** Keep the report and the captures with the port.

## Rules in this pack

Ids are short; the full id is `remix-to-react-router7/<id>`. Cite them in your mapping rows. Every file below starts with front
matter (`when`, `level`, `check`, `evidence`) and every rule has an id; see `docs/rules/STYLE.md`.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (9) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (8) |
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (5) |
| [mappings/build.md](mappings/build.md) | plan, scaffold, port, fix | compiler, Vite, config, CSS, scripts | `build.*` (12) |
| [mappings/flags.md](mappings/flags.md) | plan, port, fix | future flags | `flags.*` (9) |
| [mappings/imports.md](mappings/imports.md) | port, fix | packages, imports | `imports.*` (6) |
| [mappings/routes.md](mappings/routes.md) | port, fix | routes.ts, route ids, resource routes, error pages | `routes.*` (6) |
| [mappings/data.md](mappings/data.md) | port, fix | loaders, actions, responses, types | `data.*` (8) |
| [mappings/entries.md](mappings/entries.md) | port, fix | entry.server, entry.client, root | `entry.*` (5) |
| [mappings/not-exercised.md](mappings/not-exercised.md) | plan, port | v1 routes, routes option, custom servers, Cloudflare, fetchers, defer, headers | `docs.*` (10, docs only) |
