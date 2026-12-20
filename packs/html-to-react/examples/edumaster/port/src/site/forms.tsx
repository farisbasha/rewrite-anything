// form-validation.js, on the pages whose file loads it (state.02): rules from data-rules checked in order, the first failing
// rule's message under the field (form.02); blur validates one field, input clears its error (form.03); an empty optional field
// passes (form.04); a valid submit shows the success message, resets the form (form.05) and hides the message after 5 s (form.06).
// The browser's own type="email" check still runs before the submit event (form.01): no noValidate.
import {
  type ChangeEvent,
  createContext,
  type FormEvent,
  type FormHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { useLocation, useNavigate } from 'react-router';
import { R } from './Reveal';

const validators: Record<string, (value: string, param?: string) => boolean> = {
  required: (v) => v.trim() !== '',
  email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
  phone: (v) => /^[\d\s\-+()]{7,20}$/.test(v),
  minLength: (v, min) => v.trim().length >= Number(min),
  maxLength: (v, max) => v.trim().length <= Number(max),
};
const messages: Record<string, string> = {
  required: 'This field is required.',
  email: 'Please enter a valid email address.',
  phone: 'Please enter a valid phone number.',
  minLength: 'Must be at least {0} characters.',
  maxLength: 'Must be at most {0} characters.',
};

/** The message of the first rule the value fails, or null when it passes. */
export function check(value: string, rules: string[]): string | null {
  if (value.trim() === '' && !rules.includes('required')) return null;
  for (const rule of rules) {
    const [name, param] = rule.split(':');
    const test = validators[name];
    if (test && !test(value, param)) return messages[name].replace('{0}', param || '');
  }
  return null;
}

type Field = { validate: () => boolean; reset: () => void };
const FormCtx = createContext<{ register: (id: string, f: Field) => () => void; success: boolean } | null>(null);
const GroupCtx = createContext<{ show: (text: string | null) => void; hide: () => void; text: string; visible: boolean } | null>(null);

export function VForm({ className, children, ...rest }: FormHTMLAttributes<HTMLFormElement> & { className?: string }) {
  const fields = useRef(new Map<string, Field>());
  const [success, setSuccess] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const register = (id: string, f: Field) => {
    fields.current.set(id, f);
    return () => {
      fields.current.delete(id);
    };
  };
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    let ok = true;
    for (const f of fields.current.values()) if (!f.validate()) ok = false;
    if (!ok) return;
    setSuccess(true);
    for (const f of fields.current.values()) f.reset();
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSuccess(false), 5000);
  };
  const props = { className, onSubmit, 'data-validate': '', ...rest };
  return (
    <FormCtx.Provider value={{ register, success }}>
      {className?.split(' ').some((c) => c.startsWith('reveal')) ? (
        <R as="form" {...props} className={className ?? ''}>
          {children}
        </R>
      ) : (
        <form {...props}>{children}</form>
      )}
    </FormCtx.Provider>
  );
}

export function VSuccess({ children, style }: { children: ReactNode; style?: React.CSSProperties }) {
  const form = useContext(FormCtx);
  return (
    <div className={form?.success ? 'form-success-msg form-success-msg--visible' : 'form-success-msg'} style={style}>
      {children}
    </div>
  );
}

export function VGroup({ children, ...rest }: { children: ReactNode; className: string; style?: React.CSSProperties }) {
  const [state, setState] = useState({ text: '', visible: false });
  const ctx = {
    ...state,
    // the message text stays in the element after it is hidden, as textContent does in the original
    show: (text: string | null) => setState((s) => (text === null ? { ...s, visible: false } : { text, visible: true })),
    hide: () => setState((s) => ({ ...s, visible: false })),
  };
  return (
    <GroupCtx.Provider value={ctx}>
      <div {...rest}>{children}</div>
    </GroupCtx.Provider>
  );
}

export function VError() {
  const g = useContext(GroupCtx);
  return <span className={g?.visible ? 'form-error form-error--visible' : 'form-error'}>{g?.text}</span>;
}

function useField(rules: string, className: string | undefined, initial = '') {
  const form = useContext(FormCtx);
  const group = useContext(GroupCtx);
  const id = useId();
  const [value, setValue] = useState(initial);
  const [error, setError] = useState(false);
  const current = useRef(value);
  current.current = value;
  const list = rules.split('|');
  const validate = () => {
    const msg = check(current.current, list);
    setError(msg !== null);
    group?.show(msg);
    return msg === null;
  };
  useEffect(() => form?.register(id, { validate, reset: () => setValue(initial) }));
  return {
    value,
    'data-rules': rules,
    className: [className, error ? 'form-control--error' : ''].filter(Boolean).join(' ') || undefined,
    onBlur: () => validate(),
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      setValue(e.target.value);
      setError(false);
      group?.hide();
    },
  };
}

type WithRules = { rules: string };
export function VInput({ rules, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & WithRules) {
  return <input {...rest} {...useField(rules, className)} />;
}
export function VTextarea({ rules, className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & WithRules) {
  return <textarea {...rest} {...useField(rules, className)} />;
}
export function VSelect({ rules, className, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & WithRules) {
  return <select {...rest} {...useField(rules, className)} />;
}

/**
 * A form the page's scripts leave alone (no validation script on this page, or no data-validate): the browser submits it with
 * GET to its action, or to the page's own address, and loads that page (route.06, form.07).
 */
export function NativeForm({ action, children, ...rest }: FormHTMLAttributes<HTMLFormElement>) {
  const navigate = useNavigate();
  const location = useLocation();
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const query = new URLSearchParams(
      [...new FormData(e.currentTarget).entries()].map(([k, v]) => [k, String(v)] as [string, string]),
    ).toString();
    navigate(`${action ?? location.pathname}?${query}`);
  };
  return (
    <form action={action} {...rest} onSubmit={onSubmit}>
      {children}
    </form>
  );
}
