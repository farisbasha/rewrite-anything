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

- 5. Port, first build: `vite build` failed on `src="assets/conduit-logo.svg"`: the Vue compiler turns a relative `src` into a
  module import (`transformAssetUrls`). Set `transformAssetUrls: false`, so the URL stays relative to `<base href="/">` as in the
  original. Rule `check.08`.
- 6. Port, while writing the templates: the pre-port rule `check.02` said Vue's `condense` keeps the spaces around a text, as Angular
  does. It does not for interpolations: `condenseWhitespace` (`@vue/compiler-core` 3.5.48) drops a whitespace-only node that is the
  first or last child, so `<li>\n {{ tag }}\n</li>` compiles to `"foo"` (checked with `compile()`), and the favourite count in the
  slot would lose the space after the heart. The templates write those spaces in the interpolation. Rule `check.02` corrected.
- 7. First comparison (local: port on macOS Chrome 159 against capture A of the hosted precheck, structure only,
  `results/first-local-run-desktop.txt`): 6 of 26 states pass; every other failing state is text-colour findings of dE 3 to 15
  from font rasterisation on two systems, except `login-signed-in`: the port drew the Home link active (`#333333` against
  `#b2b2b2`). Vue Router's first location is `/`, which the exact Home link matched; Angular's `RouterLinkActive` does nothing until
  `router.navigated`. Fixed with a flag set in `afterEach`. Rule `check.11`.
- 8. Port: `/login` and `/register` share the auth page. Vue reuses the instance when only the route record changes, Angular makes
  a new one; tapping "Need an account?" would have kept the sign-in face. The routed page is keyed by its route record. Not in
  the flow; rule `routing.04` corrected.
- 9. Hosted run on the port's branch (web-proof.yml run 50678803633, both viewports): 52 of 52 pass at 0 px, no change after it.
  Planted defects on the same commit (web-mutants.yml run 50678824976): 20 of 22 caught, each row as pre-registered.

## Turned into rules

- forms.06: from entry 1
- forms.03: from entry 2
- http.06: from entry 3
- routing.05: from entry 4
- routing.07: from entry 4
- check.08: from entry 5
- check.02: from entry 6
- check.11: from entry 7
- routing.04: from entry 8

## Not turned into rules

- `*ifAuthenticated` hides its block when a new user object arrives while it is shown (it toggles on every emission of
  `isAuthenticated`, which follows `currentUser` by reference). Ported as it is (`src/lib/if-authenticated.ts`); not reached by the
  flow. A quirk of this directive, not of Angular.
- The article and profile pages store `err.errors` (the inner object) when their request fails, so the error list they draw is
  empty. Ported as it is; not reached by the flow.
