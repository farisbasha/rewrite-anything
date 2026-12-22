---
when: phase=port|fix, mode=web
level: must
check: review
evidence: https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/guide/components/provide-inject.md
---
# Provide and inject

| id | Options API | Composition API | Why |
|---|---|---|---|
| inject.01 | `provide() { return { config: () => this.config } }` (getters) | `provide('config', () => config.value)` | Keep the shape the consumers call: a consumer that calls `config()` breaks when it gets a ref. |
| inject.02 | `provide() { return { user: this.user } }` (a value) | `provide('user', readonly(user))` with the ref | The Options API version was not reactive unless it passed a reactive object; "this does **not** make the injection reactive". A ref keeps updates flowing. |
| inject.03 | `inject: { config: { default: () => ({}) } }` | `inject('config', () => ({}), true)` | The Options API calls a function default as a factory; `inject()` does so only with `true` as the third argument ("`true` must be passed as the third argument"). Without it the default is the function itself. |
| inject.04 | `inject: ['config']` with no default | `inject('config')` | "In the case where the key is not provided, there will be a runtime warning": the console check sees it. |
| inject.05 | string keys used in many files | an exported `InjectionKey` symbol in one module | Types reach the consumer; a typo is a type error, not a silent default. |
| inject.06 | `provide` in a component created after an `await` | call `provide()` synchronously in setup | Like hooks, `provide` and `inject` need the current instance. |

Upstream: [provide/inject](https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/guide/components/provide-inject.md) ("Injection Default Values", "Working with Reactivity", "Working with
Symbol Keys"), [options: composition](https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/api/options-composition.md) ("a factory function is needed for object types"), [composition API: dependency injection](https://github.com/vuejs/docs/blob/f66b5825d64a722ea6abc6eaae9974aa09c0c109/src/api/composition-api-dependency-injection.md).
Sample: [App.vue](https://github.com/bastienwirtz/homer/blob/d63fb61a15cd9b779bb53023138147ee187fc59f/src/App.vue) (`provide()` of two getters), [mixins/service.js](https://github.com/bastienwirtz/homer/blob/d63fb61a15cd9b779bb53023138147ee187fc59f/src/mixins/service.js) (`inject` with a default).
