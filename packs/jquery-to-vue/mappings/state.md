---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://vuejs.org/guide/reusability/composables.html
---
# Page state, forms and shared state

Where state that jQuery code keeps in globals, in the DOM or in `localStorage` goes in Vue. The sample keeps one user in
`localStorage` and no state shared between components of one page (`state.04`).

| id | jQuery | Vue | Why |
|---|---|---|---|
| state.01 | A value read from the DOM each time (`$('#title').val()`, an `.active` class) | A `ref` the template renders | Reading the DOM after a change in Vue reads the frame before the next render. |
| state.02 | An object of related fields (a form, a filter) | `reactive({...})`, or one `ref` per field | `reactive` is "Not destructure-friendly": a destructured field is a plain copy. Pass the whole object. |
| state.03 | `$('form').serialize()` | `v-model` on each field, then `URLSearchParams` built from the fields that `.serialize()` would send | `.serialize()` sends only "successful controls" that have a `name`, leaves out the submit button and file inputs, and sends checkboxes only "if they are checked". *Docs only.* |
| state.04 | A global variable or `$.data(document.body, ...)` read by several handlers of one page | A composable (`useJobs()`), its state created inside it | A composable is "a function that leverages Vue's Composition API to encapsulate and reuse stateful logic"; each component calling it "will create its own copies" of the state. |
| state.05 | A global read and written by several pages or widgets mounted at once | A Pinia setup store (`defineStore('jobs', () => {...})`) | Pinia: "`ref()`s become `state` properties", and "you must return all state properties". *Docs only.* |
| state.06 | Several values read from a Pinia store in a component | `storeToRefs(store)` | Destructuring a store "breaks reactivity"; actions can be destructured directly. *Docs only.* |
| state.07 | `localStorage` read once at load (`JSON.parse(localStorage.getItem('user'))`) | Read it in setup, write it where the original writes it | A page load is the only time the original reads it; a `watch` that writes on every change stores values the original never stores. |
| state.08 | A message element whose class a handler sets and a `setTimeout` takes off again | A `ref` for the text and one for the class, the timeout clearing only the class it set | jQuery's `removeClass('success')` after 5 s leaves the text; a newer message's class must survive an older timeout. |
| state.09 | A `<select>` whose first option is selected because it comes first | `v-model` initialised to that option's value | "If the initial value of your `v-model` expression does not match any of the options, the `<select>` element will render in an "unselected" state." |
