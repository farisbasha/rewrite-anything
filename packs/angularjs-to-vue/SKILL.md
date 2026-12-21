---
name: rewrite-anything-angularjs-to-vue
description: Port an AngularJS app to Vue one screen at a time and check each screen against the original with rwa. Use when asked to rewrite, migrate or port an AngularJS app (or some of its screens) to Vue.
---

# AngularJS to Vue

Port an AngularJS 1.x application (components and controllers with `controllerAs`, services, ui-router states with `resolve`,
`$http` with interceptors, `ng-model` forms, filters, `$scope` events) to Vue 3 state by state: copy each template and change only
its syntax, keep the original's elements and whitespace, turn services into a Pinia store and plain modules, each `resolve` into an
awaited navigation guard, `$emit`/`$broadcast` into events and watched props, filters into functions and `$http` with its
interceptor into one fetch wrapper. Check every state in the same browser against the original with `rwa web capture` and
`rwa web compare` (structure, pixels, console). A state is done when both comparators pass it at the default thresholds at both
viewports.

## Guardrails

- Do not change the original app. It is the reference; build it with its own tools and a lockfile.
- A state is done only when `rwa web compare` passes it with the default thresholds. Never edit thresholds to make it pass.
- Keep a `MAPPING.md` next to the new app: every original file, the new file, every rule used.
- Keep the AngularJS elements (`<article-list>`, `<ng-transclude>`, `<div ui-view>`) and the template's whitespace (`check.01` to `check.04`): compile with `whitespace: 'preserve'`.
- Await what a `resolve` awaited before the route is entered (`routing.03` to `routing.07`): the abstract state's `verifyAuth` first.
- Port what `ng-model` writes, not only what the field shows (`forms.02`, `forms.03`), and cancel `<a href="">` clicks (`forms.08`).
- Keep the original's quirks that show; fix them after the proof, as their own change.

## Method

1. **Inventory.** List every state with its `url`, `abstract`, `resolve`, controller, template and children, and the
   `otherwise` rule; every component with its bindings and transclusion; every service, directive, filter and interceptor; every
   `$emit`, `$broadcast` and `$watch` with its sender and receiver (`checklists/pre-port.md`).
2. **Build the original once.** Use its own build (here `gulp build` on an old node) and a lockfile, install scripts off; replace
   only the API address and dead hosts, and say which lines. Capture it twice at both viewports: the two runs must match.
3. **Scaffold the Vue app.** Vite with `@vitejs/plugin-vue` (`whitespace: 'preserve'`, `isCustomElement` for the AngularJS tags),
   Vue Router with hash history, Pinia, the original's `index.html` links plus the `.ng-hide` rule. The example is
   `examples/conduit/port/`.
4. **Port one state.** The fetch wrapper and the user store first (`mappings/services-and-http.md`), then the route and its guards
   (`mappings/routing-and-resolves.md`), then the template copied from the original file and its components
   (`mappings/components-and-templates.md`, `mappings/forms.md`), then what the DOM must keep (`mappings/what-the-check-sees.md`).
5. **Check loop.** Capture the state with the flow, compare, fix one cause per iteration, rerun (`checklists/per-unit.md`).
6. **Report.** `rwa web report` writes the proof report; keep it with the port and list what the flow does not cover
   (`checklists/done-when.md`).

## Rules in this pack

Ids are short; the full id is `angularjs-to-vue/<id>`. Cite them in your mapping rows. Every file below starts with front matter
(`when`, `level`, `check`, `evidence`) and every rule has an id; see `docs/rules/STYLE.md`.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (5) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (7) |
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (6) |
| [mappings/components-and-templates.md](mappings/components-and-templates.md) | port, fix | components, templates | `comp.*` (23) |
| [mappings/routing-and-resolves.md](mappings/routing-and-resolves.md) | port, fix | routing | `routing.*` (15) |
| [mappings/services-and-http.md](mappings/services-and-http.md) | port, fix | state, data | `state.*` (3), `http.*` (6) |
| [mappings/forms.md](mappings/forms.md) | port, fix | forms | `forms.*` (11) |
| [mappings/what-the-check-sees.md](mappings/what-the-check-sees.md) | prove, fix | proof | `check.*` (10) |
