// @angular/forms validators.ts at v21.2.12, copied so the port accepts and refuses the same values (forms.03, forms.04).
const EMAIL_REGEXP =
  /^(?=.{1,254}$)(?=.{1,64}@)[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

// isEmptyInputValue: null, undefined or length 0. Spaces are a value.
const isEmpty = (v: string | null | undefined) => v == null || v.length === 0;

export const required = (v: string | null | undefined) => !isEmpty(v);

// Validators.email: an empty value passes (an optional control); otherwise the regexp decides. Returns true when invalid.
export const emailInvalid = (v: string | null | undefined) => !isEmpty(v) && !EMAIL_REGEXP.test(v as string);
