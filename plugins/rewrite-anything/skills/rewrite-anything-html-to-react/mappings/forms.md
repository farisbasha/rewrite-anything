---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://github.com/muhammad-usman-web-dev/edumaster-multi-page/blob/7abac751ef8e1f95b845a60d8a53db7d021cc083/assets/js/form-validation.js
---
# Forms and validation

Written before the port from MDN (https://developer.mozilla.org/en-US/docs/Web/HTML/Constraint_validation,
https://developer.mozilla.org/en-US/docs/Web/API/HTMLFormElement/reset), the React documentation
(https://react.dev/reference/react-dom/components/input) and the pinned sample's `form-validation.js`.

| id | HTML, CSS and JavaScript | React | Why |
|---|---|---|---|
| form.01 | `type="email"`, `type="tel"`, no `required`, no `novalidate` | the same attributes, nothing added | the browser checks `type="email"` before the submit event: an address without `@` stops the submit before any script message |
| form.02 | rules in `data-rules="required\|email\|minLength:10"`, checked in order, the first failing rule's message shown | the same rules in the same order with the same message texts | the order decides which message a field shows |
| form.03 | `blur` validates one field, `input` clears its error | `onBlur` validates, `onChange` clears | React's `onChange` fires on every input event, as the original's `input` listener |
| form.04 | an optional field left empty passes every rule | skip the rules for an empty field without `required` | a phone rule on an empty optional field shows an error the original never showed |
| form.05 | `form.reset()` after a successful submit | set every field back to its initial value, the select to its first option | controlled fields ignore `reset()` |
| form.06 | a success message shown by a class and hidden by a `setTimeout` | state, with the same delay, and the timer cleared on unmount | a timer that outlives the page writes state on an unmounted component |
| form.07 | a form on a page that does not load the validation script (`data-validate` but no handler) | a plain form with no `onSubmit`: the browser submits it to the page's own address | adding validation there changes what the page does |
