---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://pinia.vuejs.org/cookbook/migration-vuex.html
---
# Stores, router and global helpers (docs only)

The pre-registered application has no store, no router and no filter: these rows stay **docs only** until an application has them.

| id | Options API | Composition API | Why |
|---|---|---|---|
| global.01 | `this.$store`, `mapState`, `mapActions` (Vuex 4) | keep Vuex: `const store = useStore()`, `computed(() => store.state.x)` | Moving to Pinia is a second migration; do it after the proof passes, as its own step (`vue2-to-vue3` rules `store.*`). |
| global.02 | Vuex moved to Pinia anyway | one store per module, as in `vue2-to-vue3` `store.01` to `store.06`; `storeToRefs(store)` to destructure | A destructured store field is a plain copy (`state.03`). |
| global.03 | `this.$router.push`, `this.$route.params.id` | `const router = useRouter()`, `const route = useRoute()`; watch `() => route.params.id` | `route` is reactive as a whole; `const { id } = route.params` is read once. |
| global.04 | `beforeRouteEnter`, `beforeRouteLeave` in the component | `onBeforeRouteLeave`, `onBeforeRouteUpdate`; `beforeRouteEnter` has no composable: keep it in a separate `<script>` block or move it to the route | `<script setup>` runs after the guard that creates it. |
| global.05 | `this.$http`, `this.$t` from `app.config.globalProperties` | import the module, or the library's composable (`useI18n()`) | Global properties are reachable from templates, not from setup. |
| global.06 | a filter (`{{ price \| currency }}`) | a function or a computed; filters were removed in Vue 3 (`vue2-to-vue3` `removed.01`) | Only a Vue 2.x original has them; it needs the Vue 2 to 3 pair first. |

Upstream: [Pinia: migrating from Vuex](https://pinia.vuejs.org/cookbook/migration-vuex.html), [Vue Router: composition API](https://router.vuejs.org/guide/advanced/composition-api.html),
[Vuex: composition API](https://vuex.vuejs.org/guide/composition-api.html), [filters removed](https://v3-migration.vuejs.org/breaking-changes/filters.html),
[application API: globalProperties](https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/api/application.md).
