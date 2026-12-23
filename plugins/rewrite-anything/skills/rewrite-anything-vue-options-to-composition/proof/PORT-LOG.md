# Port log: vue-options-to-composition

Written while preparing the pre-registration and, later, during the port. The first entries came before any port file.

## What I read

- This repository: AGENTS.md, the pack cards in harness/contrib/pack/ and pack-web.md, docs/packs/STYLE.md, packs/wanted.yaml
  (vue-options-to-composition), the vue2-to-vue3 pack (layout, rules, proof folder) and the registration-stage jquery-to-vue pack,
  the web flow driver (src/modes/app/drivers/web/flow.ts, the static server in capture.ts) and the definition-of-done check
  (src/core/packs/done.ts).
- The original at d63fb61a (Homer v26.12.3): src/App.vue, src/main.js, src/mixins/service.js, src/mixins/theme.js, the components
  ConnectivityChecker, DarkMode, SettingToggle, SearchInput, Navbar, Message, Service, ServiceGroup, DynamicTheme, GetStarted,
  services/Generic.vue and services/Ping.vue, vite.config.js, package.json, src/assets/app.scss (the navbar below 1024 px),
  dummy-data/README.md, resolve.js, demo.yml, demo-features.yml, demo-minimal.yml and external/features.yml.
- Not used as a port: the `composition/` examples of vuejs/core next to the `classic/` ones (read while choosing the original).
- Upstream, vuejs/docs at f66b5825: reactivity fundamentals, computed, watchers, lifecycle, template refs, props, events,
  fallthrough attributes, provide/inject, composables (vs. mixins), TypeScript with the Composition API, the `<script setup>` API
  page, the Composition API pages on lifecycle, setup, reactivity core, utilities and dependency injection, options: composition,
  options: state, the component instance page.

## Log

1. The wanted catalogue names no sample. The Vue originals already in this repository are Vue 2 (vue2-to-vue3) or already in the
   Composition API (vue-to-react); the vuejs/core classic examples have no build and none of the hard parts. Homer is Vue 3.5 with
   every component in the Options API and ships its own offline demo data, so it was chosen.
2. `App.vue` calls `this.$refs.checker?.checkOffline()` on its `ConnectivityChecker` child. With the child in `<script setup>`
   and no `defineExpose`, the optional call does nothing and no error is logged ("closed by default"). Written down as `comp.05`;
   the pre-registration lists the state it is visible in and a planted defect for it.
3. `mixins/service.js` declares the props `item` and `proxy`, injects `config` with a function default, calls `this.fetchData`
   that each card defines, reads `this.$options.autoUpdate` and registers `this` in an update scheduler. Each became a rule:
   `mixin.02`, `mixin.03`, `mixin.05`, `mixin.07`, `mixin.06`.
4. The mixin's `inject` default is `() => ({})`. The Options API calls a function default as a factory; `inject()` needs `true` as
   its third argument to do the same (Composition API: dependency injection page). Written down as `inject.03`.
5. `Message.vue` watches its `item` prop with `immediate: true` and drops a response when `item !== this.item` after an `await`.
   Without `immediate` the remote message never loads on the first page. Written down as `watch.03` and `state.07`.
6. `SearchInput.vue` keeps its document key listener in `this._keyListener` and `mixins/service.js` keeps `this.endpoint`:
   fields set in hooks, never in `data`. Written down as `state.04`.
7. `App.vue` has `created: async function`, sets `window.onhashchange` there and clears it in `beforeUnmount`. Written down as
   `life.02` and `life.05`.
8. Below 1024 px Homer shows the navbar's end items (dark mode, layout, search) but hides the links until the menu button is
   pressed, and the menu button does not exist above that width. The flow therefore clicks only the toggles and reaches pages by
   address and `goto`, never by a navbar link.
9. The capture serves the built folder as files, not through upstream's `dummy-data/resolve.js`; requests that need a body or an
   XML-RPC method name may fail on both sides. Recorded in the pre-registration's setup, not tuned.
10. The capture machine: this pair's first capture is the hosted preview (GitHub-hosted ubuntu); the machine that wrote the
    pre-registration has no browser budget and no room to install the original. The pre-registration says so.

11. The port was written on 23 December 2026: `src/composables/useService.js` and `useTheme.js` first, then `App.vue` and the 13
    components, then Generic, `_error` and six cards (Ping, PiHole, OpenWeather, Linkding, CopyToClipboard, ThemeChooser) as the
    pattern, then the other 61 cards following it. Only script blocks changed: a check compares every `.vue` file of the port with
    the original with the script blocks removed (83 files, 0 differences).
12. The first shape, `useService(props, { fetchData })` with the mixin's `created` inside, cannot work: `fetchData` calls `load`,
    which the same statement is still destructuring (temporal dead zone). The composable became two steps, `useService(props)` then
    `start({ fetchData })`, with the card's own `created` code after `start` (PiHole).
13. `utils/updateScheduler.js` (kept unchanged) identifies what it is given by `component._uid || component.$.uid` and names it
    with `$options.name` and `item.name` in its log. The scheduler key of `mixin.06` therefore carries `_uid` (a counter from 1, as
    0 would read as missing), `$options.name` and a getter for `item`. Used by `useService`, `Message` and `ConnectivityChecker`.
14. `SearchInput.vue` has `ref="search"` on its input and a method `search()` that the same template calls. The element is read with
    `useTemplateRef("search")` into a variable named `input`. Homer's own `SearchInput` tests pass on it; Vue's dev build warns
    "Template ref "search" used on a non-ref value" (runtime-core 3.5.47 `canSetSetupRef`), the production build does not.
15. `ConnectivityChecker` emits `network-status-update` without an `emits` option. The port declares it to get `emit()`; the
    listener no longer also lands on the root element as a native listener (`comp.03`). Nothing renders differently.
16. Many cards write a response into a field of the same name: `.then((stats) => { this.stats = stats; })`. In setup the parameter
    hides the ref, so those parameters were renamed (`s`, `found`, `missing_` ...) in about 30 cards; the refs keep their names.
17. The original has no `deep` watcher (see PREREG amendment 1).
18. Homer's own unit tests at the pin, run on the port's build checkout (Fida's Mac, node 22, vitest 5.1.2, jsdom): App 39, the
    components and utils files, and the cards file: the cards file reads `card.vm.serverError`, which a `<script setup>` card exposes
    only when it destructures `serverError` itself, so 27 cards fail there with `undefined`. With a copy of that test that reads
    `serverError` from the composable instead, all 68 cards pass. The first run of that copy failed one card, SpeedtestTracker:
    its template reads `serverError`, which it had not destructured ("Property "serverError" was accessed during render but is not
    defined"). Fixed before any capture.
19. The port folder holds only what the port wrote (`src/App.vue`, `src/components/`, `src/composables/`). `build-port.sh` checks
    out the original at the same pin, deletes its `src/mixins/` and every `.vue` file, copies the port's files in, refuses a
    component without `<script setup>` or with `mixins:`, and builds with the original's own lockfile, so packages, Vite config,
    styles and utils are the original's byte for byte (PREREG "Target").

## Turned into rules

- comp.05: from entry 2
- mixin.02: from entry 3
- mixin.03: from entry 3
- mixin.05: from entry 3
- mixin.06: from entry 3
- mixin.07: from entry 3
- inject.03: from entry 4
- watch.03: from entry 5
- state.07: from entry 5
- state.04: from entry 6
- life.02: from entry 7
- life.05: from entry 7
- pre-port.07: from entry 8
- mixin.10: from entry 12
- mixin.11: from entry 13
- comp.12: from entry 14
- state.08: from entry 16
- per-unit.06: from entry 18

## Not turned into rules

- Entry 1: the choice of this application, not a rule of the pair.
- Entry 9: how the capture serves this application's demo data, not a rule of the pair.
- Entry 10: how this proof was run, not a rule.
- Entry 11: the order this port was written in.
- Entry 15: already `comp.03`.
- Entry 17: a fact about this application, recorded as a pre-registration amendment.
- Entry 19: how this proof builds the port, not a rule of the pair.
