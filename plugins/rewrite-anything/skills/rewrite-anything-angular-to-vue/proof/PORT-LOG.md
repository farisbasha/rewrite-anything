# Port log: angular-to-vue

Written while the port is written, not after. Each time the original surprises, the pack is silent or wrong, or a proof run finds a
difference, one entry. Card `harness/contrib/pack/3-port.md`.

## What I read

- This repository: `harness/contrib/pack.md` and its step cards, `harness/contrib/pack-web.md`, `harness/contrib/detector.md`,
  `docs/web-proofs.md`, `packs/angular-to-react/` (same original: its proof rig, `mappings/what-the-check-sees.md` and port source),
  `packs/angularjs-to-angular/` (its PREREG, mock API, flow and `mutants.sh`), `packs/vue2-to-vue3/mappings/` and
  `packs/nuxt2-to-nuxt3/mappings/` (Vue 3 rules).
- The original at `a7a19c51`: every file under `src/` (routes, config, interceptors, services, components, templates, pipes,
  the directive), `package.json`, `bun.lock` (the `marked` version), `LICENSE`.
- Upstream: Angular's `validators.ts` and `ng_no_validate_directive.ts` at v21.2.12, the `preserveWhitespaces` and data-resolver
  pages of angular.dev, the Vue Router navigation-guard guide, the Vue compiler options and the Vue 3 filters migration page.

## Log

- 1. Before the port, reading the original: the sign-in form's `type="email"` field would block a malformed address in the
  browser, yet the component checks `Validators.email` itself and shows "email is invalid". Angular's forms module adds `novalidate`
  to every `<form>` (`ng_no_validate_directive.ts`). Rule `forms.06`, defect `novalidate-missing`.
- 2. Before the port: `Validators.required` only tests the length, so a password of spaces is sent and the API refuses it
  (`validators.ts`, `isEmptyInputValue`). Rule `forms.03`, state `register-blank-password`.
- 3. Before the port: the guards read `isAuthenticated`, and the initializer loads the user before the first navigation
  (`app.config.ts`); a port that mounts first would send a signed-in visitor who reloads `/settings` to `/login`. Rule `http.06`,
  state `reload-signed-in`.
- 4. Before the port, the flow was run against the original on a hosted runner, with the `angular-to-react` port standing in as the
  port (branch `angular-vue/precheck`, never merged; run 50673440274). Every state shows what PREREG.md says, both captures of the
  original match at both viewports (0 px). Two quirks: on `unknown-route` the original logs `NG04002` and the address becomes `/`
  with an empty outlet; on `login-signed-in` the guard's refusal also leaves `/` in the address bar with an empty outlet. Rules
  `routing.05`, `routing.07`.

## Turned into rules

- forms.06: from entry 1
- forms.03: from entry 2
- http.06: from entry 3
- routing.05: from entry 4
- routing.07: from entry 4

## Not turned into rules

- None yet.
