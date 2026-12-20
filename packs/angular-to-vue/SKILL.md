---
name: rewrite-anything-angular-to-vue
description: Port an Angular app to Vue one screen at a time and check each screen against the original with rwa. Use when asked to rewrite, migrate or port an Angular app (or some of its screens) to Vue.
---

# Angular to Vue

Port an Angular application (standalone components or NgModules, services with DI, RxJS, the Angular `Router`, reactive forms,
pipes) to Vue 3 state by state: copy each template and change only its syntax, turn root services into Pinia stores or plain
modules, observables into refs, computed values and watchers, functional guards into Vue Router guards, interceptors into one fetch
wrapper, the app initializer into an awaited step before `mount`, reactive forms into reactive objects with computed validity, and
pipes into functions. Check every state in the same browser against the original with `rwa web capture` and `rwa web compare`
(structure, pixels, console). A state is done when both comparators pass it at the default thresholds at both viewports.

## Guardrails

- Do not change the original app. It is the reference; build it with its own tools and its lockfile.
- A state is done only when `rwa web compare` passes it with the default thresholds. Never edit thresholds to make it pass.
- Keep a `MAPPING.md` next to the new app: every original file, the new file, every rule used.
- Keep the Angular host elements (`<app-article-list>`) as custom elements and the template's whitespace as Angular compiles it (`check.01` to `check.04`).
- Keep every form `novalidate` and copy Angular's validators exactly, `required` without `trim()` (`forms.03`, `forms.06`).
- Await the app initializer's work before the first navigation (`http.06`): guards read the user.
- Keep the original's quirks that show (no `**` route, a guard that cancels the first navigation); fix them after the proof, as their own change.

## Method

1. **Inventory.** List every route with its path, `loadComponent`/`loadChildren`, `canActivate`, `resolve` and children; every
   component with its inputs, outputs and projected content; every service, interceptor, initializer, pipe and directive
   (`checklists/pre-port.md`).
2. **Build the original once.** Use its own package manager and lockfile, install scripts off; replace only the API address, and
   say which line. Capture it twice at both viewports: the two runs must match.
3. **Scaffold the Vue app.** Vite with `@vitejs/plugin-vue` and `compilerOptions.isCustomElement` for the `app-` tags, Vue
   Router with the same kind of history, Pinia, the original's `index.html` links and `<base href>`. The example is
   `examples/conduit/port/`.
4. **Port one state.** The fetch wrapper and stores first (`mappings/http-and-pipes.md`, `mappings/services-and-state.md`), then
   the route and its guards (`mappings/routing.md`), then the template copied from the original file and its components
   (`mappings/components-and-templates.md`, `mappings/forms.md`), then what the DOM must keep (`mappings/what-the-check-sees.md`).
5. **Check loop.** Capture the state with the flow, compare, fix one cause per iteration, rerun (`checklists/per-unit.md`).
6. **Report.** `rwa web report` writes the proof report; keep it with the port and list what the flow does not cover
   (`checklists/done-when.md`).

## Rules in this pack

Ids are short; the full id is `angular-to-vue/<id>`. Cite them in your mapping rows. Every file below starts with front matter
(`when`, `level`, `check`, `evidence`) and every rule has an id; see `docs/rules/STYLE.md`.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (5) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (7) |
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (6) |
| [mappings/components-and-templates.md](mappings/components-and-templates.md) | port, fix | components, templates | `comp.*` (18) |
| [mappings/services-and-state.md](mappings/services-and-state.md) | port, fix | state, services, rxjs | `state.*` (5), `rxjs.*` (11) |
| [mappings/routing.md](mappings/routing.md) | port, fix | routing | `routing.*` (16) |
| [mappings/forms.md](mappings/forms.md) | port, fix | forms | `forms.*` (12) |
| [mappings/http-and-pipes.md](mappings/http-and-pipes.md) | port, fix | data, pipes | `http.*` (6), `pipe.*` (5) |
| [mappings/what-the-check-sees.md](mappings/what-the-check-sees.md) | prove, fix | proof | `check.*` (10) |
