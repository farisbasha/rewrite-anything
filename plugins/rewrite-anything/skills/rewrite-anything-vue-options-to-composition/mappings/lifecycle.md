---
when: phase=port|fix, mode=web
level: must
check: review
evidence: https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/api/composition-api-lifecycle.md
---
# Lifecycle

| id | Options API | Composition API | Why |
|---|---|---|---|
| life.01 | `beforeCreate`, `created` | the top level of `<script setup>`, in the same order as the original's statements | There is no `onCreated`: setup runs where `created` ran, before the first render. |
| life.02 | `created: async function () { ...; await x; ... }` | call an `async` function from setup without awaiting it; register every hook and watcher before the first `await` | Top-level `await` in `<script setup>` makes the component async (it needs `<Suspense>`), and hooks registered after an `await` have no instance. |
| life.03 | `mounted`, `beforeUnmount`, `unmounted`, `updated` | `onMounted`, `onBeforeUnmount`, `onUnmounted`, `onUpdated` | Same timing. A listener added in `mounted` is removed in `onBeforeUnmount` with the same function object. |
| life.04 | `beforeMount` (Homer's mixin starts its scheduler there) | `onBeforeMount` | Moving it to setup runs it earlier, before the card's own setup code, where the original ran it after `created`. |
| life.05 | `window.onhashchange = this.buildDashboard` in `created` | `window.onhashchange = buildDashboard`, cleared in `onBeforeUnmount` | A method was bound to the instance; a plain function needs no binding but must be the one cleared later. |
| life.06 | `this.$nextTick(fn)` | `await nextTick()` from `vue` | Same queue. |

Upstream: [Composition API: lifecycle hooks](https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/api/composition-api-lifecycle.md), [lifecycle guide](https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/guide/essentials/lifecycle.md)
("This requires these hooks to be registered **synchronously** during component setup"), [`<script setup>` top-level await](https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/api/sfc-script-setup.md).
Sample: [App.vue](https://github.com/bastienwirtz/homer/blob/d63fb61a15cd9b779bb53023138147ee187fc59f/src/App.vue) (`created: async function`, `window.onhashchange`), [mixins/service.js](https://github.com/bastienwirtz/homer/blob/d63fb61a15cd9b779bb53023138147ee187fc59f/src/mixins/service.js) (`beforeMount`).
