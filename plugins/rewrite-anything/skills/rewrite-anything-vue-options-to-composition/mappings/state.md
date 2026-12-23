---
when: phase=port|fix, mode=web
level: must
check: review
evidence: https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/guide/essentials/reactivity-fundamentals.md
---
# State: data, ref, reactive

| id | Options API | Composition API | Why |
|---|---|---|---|
| state.01 | `data() { return { filter: '', vlayout: true } }` | one `ref()` per field: `const filter = ref('')`; read and write `filter.value` in the script, `filter` in the template | The template unwraps top-level refs, the script does not: `if (filter)` on a ref is always true. |
| state.02 | a `data` object that the code replaces whole (`this.config = merge(defaults, config)`) | `ref()`, never `reactive()` | "Cannot replace entire object": a new object assigned to a `reactive` variable loses the connection to the template. |
| state.03 | `const { remaining } = this` or a field passed to a function | read `state.remaining` or `x.value` where it is used; `toRefs()` when a composable returns a `reactive` | "Not destructure-friendly": a destructured primitive is a copy and stops updating, without an error. |
| state.04 | a field set in `created` and never shown (`this.endpoint`, `this._keyListener`, `this.beforeEditCache`) | a plain `let` (or `const`) in `<script setup>` | It was never reactive; a `ref` changes nothing but adds `.value` everywhere. Keep it outside `data` as the original did. |
| state.05 | a field declared in `data` with `null` and filled later | `ref(null)` (`shallowRef` for a large object nobody mutates deeply) | A field left out of `data` in the original was not reactive: check which side of state.04 it is on before you choose. |
| state.06 | `this.$data`, `this.$options.data()` to reset a form | a factory function: `const initial = () => ({...})`, `Object.assign(form, initial())` on a `reactive` | There is no instance `$data` in `<script setup>`. |
| state.07 | an object compared by identity (`item !== this.item`) | compare `toRaw()` on both sides when one side came out of a `reactive` and the other did not | `reactive()` returns a proxy; a proxy and its raw object are not `===`. |
| state.08 | `.then((stats) => { this.stats = stats; })`, a parameter or local with the name of a `data` field | rename the parameter or local (`(s) => { stats.value = s; }`), never the ref | In setup both are plain identifiers: `stats.value = stats` writes to the response object and the card keeps its empty state, without an error. |

Upstream: [reactivity fundamentals](https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/guide/essentials/reactivity-fundamentals.md) ("Limitations of `reactive()`": "Cannot replace
entire object", "Not destructure-friendly"), [toRefs](https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/api/reactivity-utilities.md), [toRaw](https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/api/reactivity-advanced.md).
Sample: [App.vue](https://github.com/bastienwirtz/homer/blob/d63fb61a15cd9b779bb53023138147ee187fc59f/src/App.vue) (`data`, `this.config = merge(...)`), [SearchInput.vue](https://github.com/bastienwirtz/homer/blob/d63fb61a15cd9b779bb53023138147ee187fc59f/src/components/SearchInput.vue)
(`this._keyListener`), [Message.vue](https://github.com/bastienwirtz/homer/blob/d63fb61a15cd9b779bb53023138147ee187fc59f/src/components/Message.vue) (`item !== this.item`),
[services/AdGuardHome.vue](https://github.com/bastienwirtz/homer/blob/d63fb61a15cd9b779bb53023138147ee187fc59f/src/components/services/AdGuardHome.vue) (`.then((stats) => { this.stats = stats; })`).
