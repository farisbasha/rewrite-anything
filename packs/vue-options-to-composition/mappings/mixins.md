---
when: phase=port|fix, mode=web
level: must
check: review
evidence: https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/guide/reusability/composables.md
---
# Mixins to composables

| id | Options API | Composition API | Why |
|---|---|---|---|
| mixin.01 | `mixins: [service]` | `const { load, fetch, isValueShown } = useService(props, ...)` in each component; return only what the component uses | A composable makes each property's source visible; name clashes the mixin hid now show as duplicate declarations. |
| mixin.02 | props declared in the mixin (`item`, `proxy`) | declare them in every component's `defineProps` and pass `props` to the composable | A composable cannot declare props; a prop missing from `defineProps` lands in `$attrs` and on the root element. |
| mixin.03 | `inject` in the mixin | `inject()` inside the composable, called from setup | `inject()` works only during setup, so the composable must be called at the top level, never in a callback. |
| mixin.04 | the mixin's `created` runs, then the component's `created` | call the composable first in `<script setup>`, then the component's own setup code | "Mixin hooks are called in the order they are provided, and called before the component's own hooks." Swap them and a field the component sets is read too early. |
| mixin.05 | the mixin calls a method the component defines (`this.fetchData`, `this.autoUpdateMethod`) | pass it in: `useService(props, { fetchData })` after the function is declared | The implicit "cross-mixin communication" becomes an argument; a function declared after the call is `undefined` at that moment. |
| mixin.06 | the mixin hands `this` to a registry (`updateScheduler.register(this, ...)`) | pass a stable key object created in the composable; unregister with the same object | There is no `this`; a new object per call never matches on unregister and the timer keeps running. |
| mixin.07 | the mixin reads `this.$options.autoUpdate` | an option of the composable (`useService(props, { autoUpdate: false })`), or `defineOptions` (`comp.07`) | `$options` is not available in setup. |
| mixin.08 | a mixin's `data` field written by the component (`this.serverError = ...`) | a ref returned by the composable; the component writes `serverError.value` | Writing a destructured plain value changes a local copy only (`state.03`). |
| mixin.09 | a global mixin (`app.mixin(...)`) | an explicit composable per component, or `app.config.globalProperties` for a helper the templates call | It ran in every component, library ones included; list who used what before removing it. |
| mixin.10 | the mixin's `created` calls `this.fetchData` that the component defines, and the component's methods call the mixin's (`this.load`) | a composable in two steps: `const { load, fetch, start } = useService(props)` first, the component's functions next, then `start({ fetchData })`, then the component's own `created` code | Passing `fetchData` to the first call runs it before `const { load }` is assigned: a `ReferenceError` (temporal dead zone) on every card, no render. |
| mixin.11 | a registry that identifies `this` by an instance field (`component._uid \|\| component.$.uid`) and names it by `$options.name` | the key object of `mixin.06` carries those fields: a counter from 1 as `_uid`, `$options: { name }`, a getter for the props it logs | A bare `{}` gives `undefined` as the id: the scheduler logs "invalid component id" and never registers, and `unregister` matches nothing. |

Upstream: [composables](https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/guide/reusability/composables.md) ("vs. Mixins": "we no longer recommend using mixins in Vue 3"),
[options: composition](https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/api/options-composition.md) ("Mixin hooks are called in the order they are provided, and called before the
component's own hooks"), [provide/inject](https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/guide/components/provide-inject.md).
Sample: [mixins/service.js](https://github.com/bastienwirtz/homer/blob/d63fb61a15cd9b779bb53023138147ee187fc59f/src/mixins/service.js) (props, `inject`, `created`, `beforeMount`, `this.fetchData`,
`this.$options.autoUpdate`, `updateScheduler.register(this, ...)`), [mixins/theme.js](https://github.com/bastienwirtz/homer/blob/d63fb61a15cd9b779bb53023138147ee187fc59f/src/mixins/theme.js),
[services/Generic.vue](https://github.com/bastienwirtz/homer/blob/d63fb61a15cd9b779bb53023138147ee187fc59f/src/components/services/Generic.vue),
[utils/updateScheduler.js](https://github.com/bastienwirtz/homer/blob/d63fb61a15cd9b779bb53023138147ee187fc59f/src/utils/updateScheduler.js) (`generateComponentId`, `describe`). Temporal dead zone:
[MDN, `let`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/let#temporal_dead_zone_tdz). Port: [examples/homer/port/src/composables/useService.js](../examples/homer/port/src/composables/useService.js).
