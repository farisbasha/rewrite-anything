---
when: phase=port|fix, mode=web
level: must
check: review
evidence: https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/api/sfc-script-setup.md
---
# Components: props, emits, refs, attrs, expose

| id | Options API | Composition API | Why |
|---|---|---|---|
| comp.01 | `props: { hotkey: { type: String, default: '/' } }` | `const props = defineProps({ hotkey: { type: String, default: '/' } })`, or typed: `defineProps<{ hotkey?: string }>()` with a destructure default (3.5+) or `withDefaults` | Same runtime checks. Type-based and runtime declaration cannot be mixed in one call. |
| comp.02 | `this.item` (a prop) inside a function | `props.item`; a destructured prop (3.5+) only inside the same `<script setup>` | Passing a destructured prop into a function passes its current value; wrap it in a getter (`() => item`) to keep it live. |
| comp.03 | `emits: ['updated']`, `this.$emit('updated', v)` | `const emit = defineEmits(['updated'])` (or typed), `emit('updated', v)` | Keep every declared name: an undeclared one is also added as a native listener on the root element. |
| comp.04 | `this.$refs.search.focus()` | `const search = useTemplateRef('search')` (3.5+) or a `ref(null)` with the same name as the `ref` attribute; `search.value?.focus()` | `$refs` does not exist in setup; the ref is `null` until mount and after unmount. |
| comp.05 | a parent calls a child's method through a ref: `this.$refs.checker.checkOffline()` | in the child: `defineExpose({ checkOffline })` | "Components using `<script setup>` are **closed by default**": without `defineExpose` the call is `undefined is not a function`, and with `?.` it fails silently. |
| comp.06 | `components: { Navbar }` | import it; `<script setup>` registers every import used in the template | A component registered globally is still resolved by name; a local one that is not imported renders as an unknown element. |
| comp.07 | `name: 'Darkmode'`, `inheritAttrs: false`, a custom option (`autoUpdate: false`) | `defineOptions({ name: 'Darkmode', inheritAttrs: false, autoUpdate: false })` | Code that reads `$options.autoUpdate` (Homer's mixin) or devtools names still see them. |
| comp.08 | `this.$attrs` in a method, `inheritAttrs: false` with `v-bind="$attrs"` | `const attrs = useAttrs()`; keep `v-bind="$attrs"` in the template | `useAttrs()` is not reactive: read it in a handler or the template, never in a `computed` or `watch` source. |
| comp.09 | `directives: { 'todo-focus': fn }` | a variable named `vTodoFocus` in `<script setup>` | A local directive is found only by that `v` prefix and camelCase name. |
| comp.10 | `this.$el` | a template ref on the root element | With a fragment root, `$el` is a text node; the ref states what the original used. |
| comp.11 | `this.$parent`, `this.$root` | `provide`/`inject` (`inject.*`), or the parent's exposed API | A `<script setup>` parent is closed too: `$parent.x` from a child is `undefined`. |
| comp.12 | `ref="search"` on an element and a method `search()` that the same template calls | `const input = useTemplateRef('search')`: keep the template's `ref` string, give the variable another name; never `const search = ref(null)` | Both names cannot be one binding. With `useTemplateRef` the runtime fills `refs.search` and leaves the function alone; dev builds still warn "Template ref \"search\" used on a non-ref value", production builds do not. |

Upstream: [`<script setup>`](https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/api/sfc-script-setup.md) ("defineExpose()", "defineOptions()", "useSlots() & useAttrs()"), [props](https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/guide/components/props.md)
("Reactive Props Destructure", "Passing Destructured Props into Functions"), [TypeScript with the Composition API](https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/guide/typescript/composition-api.md),
[template refs](https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/guide/essentials/template-refs.md), [fallthrough attributes](https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/guide/components/attrs.md), [events](https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/guide/components/events.md),
[custom directives](https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/guide/reusability/custom-directives.md). Sample: [App.vue](https://github.com/bastienwirtz/homer/blob/d63fb61a15cd9b779bb53023138147ee187fc59f/src/App.vue) (`ref="checker"`, `this.$refs.checker?.checkOffline()`),
[SearchInput.vue](https://github.com/bastienwirtz/homer/blob/d63fb61a15cd9b779bb53023138147ee187fc59f/src/components/SearchInput.vue) (`ref="search"` and `@input.stop="search(...)"`;
`setRef` and `canSetSetupRef` in [rendererTemplateRef.ts at v3.5.47](https://github.com/vuejs/core/blob/v3.5.47/packages/runtime-core/src/rendererTemplateRef.ts)), [DarkMode.vue](https://github.com/bastienwirtz/homer/blob/d63fb61a15cd9b779bb53023138147ee187fc59f/src/components/DarkMode.vue).
