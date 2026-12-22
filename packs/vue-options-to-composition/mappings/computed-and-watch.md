---
when: phase=port|fix, mode=web
level: must
check: review
evidence: https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/guide/essentials/watchers.md
---
# Computed and watchers

| id | Options API | Composition API | Why |
|---|---|---|---|
| watch.01 | `computed: { show() { ... } }` | `const show = computed(() => ...)`; `show.value` in the script | A computed is a ref: the script needs `.value`, the template does not. |
| watch.02 | `allDone: { get() {...}, set(v) {...} }` | `computed({ get: () => ..., set: (v) => ... })` | A getter-only `computed` is read-only: `v-model` on it warns and does nothing. |
| watch.03 | `watch: { item: { handler, immediate: true } }` | `watch(() => props.item, handler, { immediate: true })` | Without `immediate` the first value is never handled: Homer's message would stay empty until the page changes. |
| watch.04 | `watch: { todos: { handler, deep: true } }` on a `data` array | `watch(todos, handler, { deep: true })` on the ref | "`watch` is shallow by default": on a ref only a new array triggers; a pushed item or a toggled field does not. |
| watch.05 | `watch: { defaultValue(v) {...} }` on a prop | `watch(() => props.defaultValue, ...)` | `watch(props.defaultValue, ...)` watches a plain value once and never fires. |
| watch.06 | `'a.b.c'(v) {...}` (a dotted path) | a getter: `watch(() => a.value.b.c, ...)` | The Composition API takes no path strings. |
| watch.07 | a watcher that reads the DOM after the change | `{ flush: 'post' }` | The default runs before the owner's DOM update, as in the Options API; keep the original's flush, do not switch to `watchEffect` to "simplify". |
| watch.08 | `watch` with an explicit source | keep `watch`; use `watchEffect` only when the original watched every value its handler reads | `watchEffect` runs at once (like `immediate`) and "only tracks dependencies during its synchronous execution": after an `await` nothing is tracked. |
| watch.09 | `this.$watch(...)` in `created` with its stop handle | `const stop = watch(...)` in setup; call `stop()` where the original did | Watchers created in setup stop with the component; one created after an `await` or in a timer does not. |

Upstream: [watchers](https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/guide/essentials/watchers.md) ("Deep Watchers", "Eager Watchers", "`watch` vs. `watchEffect`", "Callback
Flush Timing"), [computed](https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/guide/essentials/computed.md), [watch API](https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/api/reactivity-core.md).
Sample: [Message.vue](https://github.com/bastienwirtz/homer/blob/d63fb61a15cd9b779bb53023138147ee187fc59f/src/components/Message.vue) (`immediate` on a prop), [DarkMode.vue](https://github.com/bastienwirtz/homer/blob/d63fb61a15cd9b779bb53023138147ee187fc59f/src/components/DarkMode.vue) and
[SettingToggle.vue](https://github.com/bastienwirtz/homer/blob/d63fb61a15cd9b779bb53023138147ee187fc59f/src/components/SettingToggle.vue) (watch on a prop).
