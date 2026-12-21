// ng-model on text, email and password inputs and on textareas, as angular.js 1.5.11 does it (rules forms.01 to forms.03,
// PORT-NOTES 3 and 4). Used as `v-ng-model="ngModel(ctrl, 'formData.email')"`.
//
// View to model (baseInputType's listener on 'input' and 'change', then $setViewValue and $$parseAndValidate):
//   - the field's text is trimmed, except for type=password (ng-trim);
//   - nothing happens when the trimmed text equals the last view value;
//   - type=email: a value that fails EMAIL_REGEXP is written as undefined (allowInvalid is off);
//   - the model is written only when the new model value differs from the previous one, which before the first write is
//     the scope's value; so typing an invalid e-mail into a form nobody touched writes nothing, and the parent object
//     (`formData`) is created by the first write, as $parse's assign creates it.
// Model to view (ngModelWatch): when the scope's value is no longer the model value, it is formatted (toString) and
// rendered ('' when empty); the field is never rewritten while the user types, so a typed trailing space stays.
const EMAIL_REGEXP =
  /^(?=.{1,254}$)(?=.{1,64}@)[-!#$%&'*+/0-9=?A-Z^_`a-z{|}~]+(\.[-!#$%&'*+/0-9=?A-Z^_`a-z{|}~]+)*@[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*$/;

function isEmpty(value) {
  return value === undefined || value === '' || value === null || value !== value;
}

// $parse(path) getter: undefined along the way is undefined
function getPath(obj, path) {
  let cur = obj;
  for (const key of path.split('.')) {
    if (cur == null) return undefined;
    cur = cur[key];
  }
  return cur;
}

// $parse(path).assign: missing objects along the way are created
function setPath(obj, path, value) {
  const keys = path.split('.');
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    if (cur[keys[i]] == null) cur[keys[i]] = {};
    cur = cur[keys[i]];
  }
  cur[keys[keys.length - 1]] = value;
}

export function ngModel(scope, path) {
  return { value: getPath(scope, path), set: (v) => setPath(scope, path, v) };
}

function format(value) {
  return isEmpty(value) ? value : value.toString();
}

function render(el, viewValue) {
  el.value = isEmpty(viewValue) ? '' : viewValue;
}

export const vNgModel = {
  mounted(el, binding) {
    const state = { model: binding.value, modelValue: binding.value.value, viewValue: undefined, composing: false };
    el._ngModel = state;
    state.viewValue = format(state.modelValue);
    render(el, state.viewValue);

    const listener = () => {
      if (state.composing) return;
      let value = el.value;
      if (el.type !== 'password') value = value.trim();
      if (state.viewValue === value) return;
      state.viewValue = value;
      const prevModelValue = state.modelValue;
      const valid = el.type !== 'email' || isEmpty(value) || EMAIL_REGEXP.test(value);
      state.modelValue = valid ? value : undefined;
      if (state.modelValue !== prevModelValue) state.model.set(state.modelValue);
    };
    el.addEventListener('compositionstart', () => {
      state.composing = true;
    });
    el.addEventListener('compositionend', () => {
      state.composing = false;
      listener();
    });
    el.addEventListener('input', listener);
    el.addEventListener('change', listener);
  },
  beforeUpdate(el, binding) {
    const state = el._ngModel;
    state.model = binding.value;
    const modelValue = binding.value.value;
    if (modelValue !== state.modelValue) {
      state.modelValue = modelValue;
      const viewValue = format(modelValue);
      if (state.viewValue !== viewValue) {
        state.viewValue = viewValue;
        render(el, viewValue);
      }
    }
  },
};
