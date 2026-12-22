---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://github.com/an-apluss/job-listing/blob/fc2b91ef239bc589ccde86f3fb6d8ea33b95a7ad/public/js/dashboard.js
---
# DOM, events and state

jQuery keeps the application's state in the DOM: an input's value, a row's cells, an option's text. A Vue component holds that state
in `ref` or `reactive` and renders the same DOM from it. Written before the port of the first sample from the pinned sample
(an-apluss/job-listing), the jQuery API pages and the Vue guide; a row marked *docs only* is not used by the sample.

| id | jQuery | Vue | Why |
|---|---|---|---|
| dom.01 | `$(document).ready(fn)` / `$(fn)` | `<script setup>` for what only sets state, `onMounted(fn)` for what reads or measures the DOM | Vue: "`onMounted` ... run code after the component has finished the initial rendering and created the DOM nodes". Register it synchronously in setup, never inside a callback. |
| dom.02 | The page's static markup in `<body>` with a script that fills it | One app per page mounted on `document.body`, its template the page's markup | `app.mount` "will replace any existing DOM nodes inside the container": the template must hold all of `<body>`, and a wrapper `<div id="app">` adds a box the original does not have. |
| dom.03 | Markup written with line breaks between inline elements (`<a>Home</a>⏎<a>Sign In</a>`) | Set the compiler's `whitespace: 'preserve'` for the port, or write the space as `{{ ' ' }}` | Vue's default `condense` removes "whitespace characters between elements that contain newlines": the links touch and every line of text shifts. |
| dom.04 | `$('#x').val()` read when the form is sent | `v-model` on a `ref` for every field the code reads or writes; read the `ref` | `v-model` "will ignore the initial `value`, `checked` or `selected` attributes": declare the initial value in the `ref`, not in the markup. |
| dom.05 | `$('#x').val(v)` written by a handler after a request (an edit form filled from `GET /jobs/2`) | Assign the `ref` bound with `v-model` | Writing `el.value` by hand is overwritten by Vue on the next render of that input. |
| dom.06 | `.on('keyup', fn)` | `@keyup="fn"` on the same element | Not `@input` and not `v-model`'s timing: keyup runs once per key and not for a paste with the mouse. *Docs only.* |
| dom.07 | `.submit(fn)` with `event.preventDefault()` and `required` fields | `@submit.prevent="fn"`, `required` kept | The browser checks `required` before submit fires: the handler never runs on an empty field, and the browser shows its own message. |
| dom.08 | Delegated `$(document).on('click', '.edit', fn)` reading `$(this).data('id')` | `@click="edit(job.id)"` on each element rendered by `v-for` | The delegated handler also runs for rows added later; `v-for` binds every new row. Keep the `data-id` attribute when a flow or a test selects by it. |
| dom.09 | A handler that reads `$(this).data('id')` (a number for `"2"`) | Pass the value from the row's data, not from the attribute | `.data()` converts `"2"` to the number 2; the row's own `id` has the type the API sent. |
| dom.10 | `$('#t').append('<tr>...')` building HTML strings | `v-for` over a `ref` array, with `:key` | Read the DOM the string produces, not the string: its whitespace text nodes and attribute order are what the page shows. |
| dom.11 | `$('#list').empty()` then a GET whose `success` appends rows | Set the array to `[]`, then append what the GET returns | Order matters: the table shows the server's order after the reload, not the order of the edits. |
| dom.12 | `$('#row').remove()` after a DELETE | Remove the item from the array | The other rows keep their place; a reload would reorder them. |
| dom.13 | `$('#sel option:selected').text(value)` to "select" a value | Keep the options' texts in a `ref` array and rename the selected one | It does not select anything: it renames the option that was selected, as the sample's update form does. Only the pixel check sees a select's shown text. |
| dom.14 | `.text()` of the selected option sent instead of `.val()` | Read the selected option's text (`select.selectedOptions[0].text`) through a template ref | The API stores what the original sends. `v-model` on a select gives the value, not the text. |
| dom.15 | An HTML string the browser repairs: `<p><h6>Label</h6>value</p>` | Write the repaired DOM: `<p></p><h6>Label</h6>value<p></p>` | A heading cannot sit inside a paragraph: the parser closes it and turns the stray `</p>` into a new empty paragraph. Vue's compiler does not repair it the same way. |
| dom.16 | API text put into an HTML string (`<h4>${job.title}</h4>`) | `{{ job.title }}`, and record the difference | The original turns markup in the data into elements; `{{ }}` escapes it. Never `v-html` to copy that: it is the original's injection bug. |
| dom.17 | `window.location.href = 'dashboard.html'` after a request; a guard on page load that sends the visitor away | Keep one Vite entry per HTML page and the same `location.href` calls | A full page load resets every `ref`; only `localStorage` survives, as in the original. |
| dom.18 | `alert()` for a validation message | `window.alert` with the same text | A flow cannot read an alert; keep it, do not turn it into markup. |
| dom.19 | A page whose first frame needs no data (a sign-in form) | Render it into the HTML at build time (`renderToString` from `vue/server-renderer`) and hydrate it with `createSSRApp` | Measured on the React port of the same sample (jquery-to-react `dom.20`): the same DOM inserted by a script after load is drawn a sub-pixel off on Chrome for Linux at a phone's scale. To be measured for Vue. |
| dom.20 | An attribute a plugin or a handler adds and removes (`removeClass('active')` leaves `class=""`; an element that never had it has no `class`) | Bind the attributes with `v-bind="obj"` and leave the key out where the original has no attribute | Vue turns an `undefined` `:class` into `class=""`; the element tree then differs from the original's on every element that never had the class. |
| dom.21 | Inputs of a prerendered, hydrated page (`dom.19`) | Read text fields from the form at submit, no `v-model`; give a submit input its `value` only in the server render (`v-bind` of an object that is empty on the client) | Vue writes `value` on every input while hydrating; a submit label written again after the first paint is drawn another way (jquery-to-react `dom.24`), and `v-model`'s server render adds `value=""`. To be measured for Vue. |
| dom.22 | A hidden input written by `$('#x').val(v)` only after a request | Write it from a template ref in that handler, no `:value` | `:value` writes `value=""` at mount; the original's input has no value until the handler runs. |
