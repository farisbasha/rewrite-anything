import { ErrorItem } from './errors';
import { isDict, PyValue } from './pyjson';
import { cpLen, pyTitle } from './text';
import { validateEmail } from './email';

/**
 * Hand-written equivalents of the pydantic models used by the reference
 * application, producing the same error locations and messages.
 */

export const MSG = {
  required: 'Field required',
  str: 'Input should be a valid string',
  list: 'Input should be a valid list',
  intParse: 'Input should be a valid integer, unable to parse string as an integer',
  intSize: 'Unable to parse input string as an integer, exceeded maximum size',
  blank: "can't be blank",
  invalid: 'is invalid',
  minPassword: 'must be at least 8 characters long',
  maxLen: (n: number) => `String should have at most ${n} character${n === 1 ? '' : 's'}`,
  modelType: (cls: string) => `Input should be a valid dictionary or instance of ${cls}`,
};

export const MISSING: unique symbol = Symbol('missing');
export type Got = PyValue | typeof MISSING;

/**
 * Attribute lookup done by ninja's DjangoGetter on whatever value a nested
 * Schema receives: dict keys for dicts, Python attributes otherwise (only
 * `str.title` can collide with a field name used here; it is a method and
 * DjangoGetter calls it).
 */
export function getterAttr(obj: PyValue, key: string): Got {
  if (isDict(obj)) return obj.has(key) ? (obj.get(key) as PyValue) : MISSING;
  if (typeof obj === 'string' && key === 'title') return pyTitle(obj);
  return MISSING;
}

/** Lookup by a plain pydantic BaseModel (no DjangoGetter): dict input only. */
export function dictAttr(obj: Map<string, PyValue>, key: string): Got {
  return obj.has(key) ? (obj.get(key) as PyValue) : MISSING;
}

export class Collector {
  errors: ErrorItem[] = [];
  add(loc: Array<string | number>, msg: string) {
    this.errors.push({ loc, msg });
  }
}

/** `str` field (optionally max_length) followed by after-validators. */
export function strField(
  c: Collector,
  loc: Array<string | number>,
  v: Got,
  opts: { maxLength?: number; before?: (v: PyValue) => string | null; after?: Array<(s: string) => string | { error: string }> } = {},
): string | undefined {
  if (v === MISSING) {
    c.add(loc, MSG.required);
    return undefined;
  }
  if (opts.before) {
    const e = opts.before(v);
    if (e) {
      c.add(loc, e);
      return undefined;
    }
  }
  if (typeof v !== 'string') {
    c.add(loc, MSG.str);
    return undefined;
  }
  if (opts.maxLength !== undefined && cpLen(v) > opts.maxLength) {
    c.add(loc, MSG.maxLen(opts.maxLength));
    return undefined;
  }
  let s = v;
  for (const fn of opts.after || []) {
    const r = fn(s);
    if (typeof r !== 'string') {
      c.add(loc, r.error);
      return undefined;
    }
    s = r;
  }
  return s;
}

export const notBlankBefore = (v: PyValue) => (typeof v === 'string' && v === '' ? MSG.blank : null);
export const notBlank = (s: string) => (s === '' ? { error: MSG.blank } : s);
export const emailFormat = (s: string) => {
  const n = validateEmail(s);
  return n === null ? { error: MSG.invalid } : n;
};

/** `list[str]` with ninja/pydantic error locations (item index as last loc). */
export function strListField(c: Collector, loc: Array<string | number>, v: PyValue): string[] | undefined {
  if (!Array.isArray(v)) {
    c.add(loc, MSG.list);
    return undefined;
  }
  const out: string[] = [];
  let ok = true;
  v.forEach((item, i) => {
    if (typeof item !== 'string') {
      c.add([...loc, i], MSG.str);
      ok = false;
    } else out.push(item);
  });
  return ok ? out : undefined;
}
