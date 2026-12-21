---
when: phase=port|fix, mode=web, area=forms
level: should
check: review
evidence: https://github.com/angular/angular/blob/v21.2.12/packages/forms/src/validators.ts
---
# Reactive forms

`FormGroup` and `FormControl` become a `reactive` object of field values plus computed validity. Written from Angular's forms
source at v21.2.12 ([validators.ts](https://github.com/angular/angular/blob/v21.2.12/packages/forms/src/validators.ts):
`isEmptyInputValue(value) { return value == null || lengthOrSize(value) === 0; }`;
[ng_no_validate_directive.ts](https://github.com/angular/angular/blob/v21.2.12/packages/forms/src/directives/ng_no_validate_directive.ts):
"Adds `novalidate` attribute to all forms by default", selector `form:not([ngNoForm]):not([ngNativeValidate])`), the Vue forms
guide (https://vuejs.org/guide/essentials/forms.html) and the sample's [auth.component.ts](https://github.com/realworld-apps/angular-realworld-example-app/blob/a7a19c511b0b25aab1d929a4c0fe6ba55aaeff5c/src/app/core/auth/auth.component.ts).

| id | Angular | Vue | Why |
|---|---|---|---|
| forms.01 | `new FormGroup({ email: new FormControl('', { nonNullable: true }) })` | `const form = reactive({ email: '' })` | `nonNullable` means `reset()` goes back to `''`, not `null`. |
| forms.02 | `formControlName="email"`, `[formControl]="ctrl"` | `v-model="form.email"` | Both update on the `input` event. |
| forms.03 | `Validators.required` | `value !== ''` (length, never `trim()`) | Angular counts `"   "` as filled; a trimmed check keeps the button disabled where the original sends the request. |
| forms.04 | `Validators.email` | Angular's `EMAIL_REGEXP` copied, and an empty value passes | Angular skips empty values; another regexp (or `type=email` validity) accepts other strings. |
| forms.05 | `[disabled]="!form.valid"` on the submit button | `:disabled="!valid"` with `valid` a computed over every control | Disabled at first paint when a required field is empty. |
| forms.06 | `<form [formGroup]>` (any form while `FormsModule` or `ReactiveFormsModule` is imported) | `<form novalidate>` | Without `novalidate` the browser checks `type="email"` and `required` itself and blocks the submit with its own bubble. |
| forms.07 | `(ngSubmit)="submit()"` | `@submit.prevent="submit()"` | Without `.prevent` the page reloads. |
| forms.08 | `<fieldset [disabled]="isSubmitting()">` | `<fieldset :disabled="isSubmitting">` | Every control inside is disabled while the request runs, and enabled again on error. |
| forms.09 | `addControl('username', ...)` in `ngOnInit` | a field that exists from the start and counts for validity only on that route | The sign-up form has three required fields, the sign-in form two. |
| forms.10 | `patchValue({ ...user, image: user.image ?? '' })` | `Object.assign(form, { image: user.image ?? '', ... })` for the fields the form has | `patchValue` ignores keys that are not controls (`token`). |
| forms.11 | `ctrl.reset('')` | `form.body = ''` | |
| forms.12 | `form.value` (enabled controls only) | a copy of the reactive object (`{ ...form }`) | The request body must have the same keys and order. |
