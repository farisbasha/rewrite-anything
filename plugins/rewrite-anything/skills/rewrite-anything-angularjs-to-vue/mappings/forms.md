---
when: phase=port|fix, mode=web, area=forms
level: should
check: review
evidence: https://github.com/angular/angular.js/blob/v1.5.11/src/ng/directive/input.js
---
# Forms and events

`ng-model` and the AngularJS event directives to `v-model` and `@` listeners. Written before the port from the pinned sample
([auth.html](https://github.com/gothinkster/angularjs-realworld-example-app/blob/08755ca543e13cb26bc7086d0596ad58567a6f78/src/js/auth/auth.html), [editor.html](https://github.com/gothinkster/angularjs-realworld-example-app/blob/08755ca543e13cb26bc7086d0596ad58567a6f78/src/js/editor/editor.html), [editor.controller.js](https://github.com/gothinkster/angularjs-realworld-example-app/blob/08755ca543e13cb26bc7086d0596ad58567a6f78/src/js/editor/editor.controller.js)),
angular.js 1.5.11 (`src/ng/directive/input.js`: `ngTrim` defaults to true for text inputs, the `EMAIL_REGEXP`;
`src/ng/directive/a.js`: an `a` with an empty `href` cancels the click), the Vue forms guide
(https://vuejs.org/guide/essentials/forms.html) and [angularjs-to-angular forms.md](../../angularjs-to-angular/mappings/forms.md).

| id | AngularJS | Vue | Why |
|---|---|---|---|
| forms.01 | `ng-model="$ctrl.formData.email"` | `:value` + `@input` that writes what `ng-model` would write (forms.02), or `v-model` where it writes the same | `v-model` writes the raw text. |
| forms.02 | what `ng-model` writes: text, e-mail and textarea trimmed (`ng-trim`), a password as typed, an e-mail that fails AngularJS's check written as `undefined` | keep what the field shows and what the model gets apart | An untrimmed value or an invalid e-mail is a different request, and the API's answer differs. |
| forms.03 | `ng-model` creates the object on the first keystroke (`formData` starts `undefined`) | start from `undefined` and add each key when its field changes | A form nobody typed in sends `{ user: undefined }`; only typed fields are keys, in typing order. |
| forms.04 | `<form ng-submit="fn()">` | `<form @submit.prevent="fn()">` | AngularJS prevents the submit when the form has no `action`. |
| forms.05 | a `<form>` without `novalidate`, `input type="email"` | the same: no `novalidate` | The browser's own checks ran in the original; Vue adds nothing. |
| forms.06 | `<fieldset ng-disabled="busy">` | `<fieldset :disabled="busy">` | Disables every control inside. |
| forms.07 | `ng-keyup="$event.keyCode == 13 && add()"` | `@keyup.enter="add()"` | Keep keyup. |
| forms.08 | `<a href="" ng-click="fn()">` | `<a href="" @click.prevent="fn()">` | AngularJS's `a` directive cancels a click on an empty `href`; in Vue the browser follows it, which loads the page again without its hash (defect `click-not-prevented`). When an **ancestor** has the handler (`<li ng-click><a href="">`, the pagination), cancel the click on the `<a>` with a native listener (a directive with `addEventListener`), never a Vue `@click.prevent`: Vue's runtime-dom skips a handler whose attach time is not earlier than the event's first Vue timestamp (`e._vts <= invoker.attached`), which is every handler under a frozen clock, so the `<li>` handler never runs (PORT-LOG entry 12). |
| forms.09 | server errors `{ errors: { field: [msg] } }` with `ng-repeat="(field, errors) in errors"` | `v-for` over the object | One line per message, field name first, in the API's order (comp.16). |
| forms.10 | a `<button type="button" ng-click>` in a form | the same `type="button"` | A plain `<button>` submits the form. |
| forms.11 | the comment form reset after a post (`resetCommentForm()`) | assign a new object to the ref | The textarea is emptied (defect `comment-box-kept`). |
