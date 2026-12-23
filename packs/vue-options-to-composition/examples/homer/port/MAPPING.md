# Mapping: which rule each file of the port used

Ids are short for `vue-options-to-composition/<id>` (the pack's `mappings/` and `checklists/`).

| File | Rules |
|---|---|
| `composables/useService.js` | mixin.01 to mixin.08, mixin.10, mixin.11, inject.03, life.04 (`onBeforeMount`), state.04 (`endpoint`) |
| `composables/useTheme.js` | mixin.01, mixin.03, inject.03 |
| `App.vue` | state.01, state.02 (`config`, `services`), watch.01, inject.01, comp.04 and comp.05 (`checker`), life.01, life.02 (async `created` called, not awaited), life.05 (`window.onhashchange`), comp.07 (`name`) |
| `components/ConnectivityChecker.vue` | comp.05 (`defineExpose({ checkOffline })`), watch.03 (immediate watcher before the `created` code), mixin.11 (scheduler key), comp.03 |
| `components/DarkMode.vue` | comp.07 (`name: "Darkmode"`), watch.05, comp.03, life.01 |
| `components/SettingToggle.vue` | watch.05, comp.03, life.01 |
| `components/SearchInput.vue` | comp.04, comp.12 (`ref="search"` beside `search()`), state.04 (key listener), life.03, life.06 |
| `components/Message.vue` | watch.03, watch.05, state.07, mixin.11 (scheduler key), life.03 |
| `components/Navbar.vue`, `Icon.vue`, `Logo.vue`, `GroupHeader.vue`, `ServiceGroup.vue`, `DynamicTheme.vue`, `GetStarted.vue` | comp.01, comp.06, comp.07 (`inheritAttrs: false` in Icon), watch.01; Logo: mixin.01 (`useTheme`) |
| `components/Service.vue` | comp.01, watch.01; the `import.meta.glob` table in a plain `<script>` (module scope, once) |
| `components/services/Generic.vue` | mixin.01 (`useTheme`), watch.01; helper constants in a plain `<script>` |
| `components/services/ThemeChooser.vue` | module-level `currentTheme` and `app` kept in a plain `<script>`, life.01 |
| `components/services/_error.vue` and the 66 other cards | mixin.01, mixin.02 (`item`, `proxy` in every `defineProps`), mixin.04 and mixin.10 (`start()` after the card's functions), mixin.08 (`serverError`), state.01, state.08, watch.01, per-unit.06 |
| Docuseal, Gitea, Matrix, Olivetin, OpenWeather, TruenasScale, Vaultwarden, Wallabag | mixin.07 (`autoUpdate: false` as a composable option) |
| PiHole | mixin.04, mixin.05 (`autoUpdateMethod` read in `onBeforeMount`) |
| OpenWeather | state.04 and life.03 (the clock interval) |
| Linkding | comp.07 (`inheritAttrs: false`), comp.08 (`v-bind="$attrs"` kept) |
| Minecraft | the mixin's `this.endpoint` read through `endpoint()` (state.04) |
