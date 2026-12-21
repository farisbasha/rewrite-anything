/** Python len() of a str: number of code points. */
export function cpLen(s: string): number {
  let n = 0;
  for (const _ of s) n++;
  return n;
}

/** Python str slicing s[:n] by code points. */
export function cpSlice(s: string, n: number): string {
  return Array.from(s).slice(0, n).join('');
}

/** Python ordering of str values (code point order). */
export function cpCompare(a: string, b: string): number {
  const ia = a[Symbol.iterator]();
  const ib = b[Symbol.iterator]();
  for (;;) {
    const x = ia.next();
    const y = ib.next();
    if (x.done && y.done) return 0;
    if (x.done) return -1;
    if (y.done) return 1;
    const cx = x.value.codePointAt(0)!;
    const cy = y.value.codePointAt(0)!;
    if (cx !== cy) return cx < cy ? -1 : 1;
  }
}

// Python's str regex classes restricted to what survives the ASCII step of slugify.
const PY_WS = ' \\t\\n\\r\\f\\v\\x1c-\\x1f';
const SLUG_STRIP = new RegExp(`[^A-Za-z0-9_${PY_WS}-]`, 'g');
const SLUG_DASH = new RegExp(`[-${PY_WS}]+`, 'g');

/** django.utils.text.slugify (allow_unicode=False) */
export function slugify(value: string): string {
  let v = value.normalize('NFKD').replace(/[^\x00-\x7f]/g, '');
  v = v.toLowerCase().replace(SLUG_STRIP, '');
  v = v.replace(SLUG_DASH, '-');
  return v.replace(/^[-_]+|[-_]+$/g, '');
}

const TITLE_DIGRAPHS: Record<string, string> = {
  '\u01c4': '\u01c5', '\u01c5': '\u01c5', '\u01c6': '\u01c5',
  '\u01c7': '\u01c8', '\u01c8': '\u01c8', '\u01c9': '\u01c8',
  '\u01ca': '\u01cb', '\u01cb': '\u01cb', '\u01cc': '\u01cb',
  '\u01f1': '\u01f2', '\u01f2': '\u01f2', '\u01f3': '\u01f2',
};

const CASED = /[\p{Lu}\p{Ll}\p{Lt}]/u;

/** Python str.title() */
export function pyTitle(s: string): string {
  let out = '';
  let prevCased = false;
  for (const ch of s) {
    if (prevCased) out += ch.toLowerCase();
    else if (TITLE_DIGRAPHS[ch]) out += TITLE_DIGRAPHS[ch];
    else {
      const up = ch.toUpperCase();
      // Title case of a single character keeps only its first letter upper-cased.
      out += up.length > 1 && Array.from(up).length > 1 ? Array.from(up)[0] + Array.from(up).slice(1).join('').toLowerCase() : up;
    }
    prevCased = CASED.test(ch);
  }
  return out;
}

/**
 * Iteration order of a CPython set built by adding `keys` (non-negative ints,
 * whose hash is the value itself) one by one. Django inserts many-to-many rows
 * in this order (`_get_target_ids` collects the ids in a set).
 */
export function pySetOrder(keys: number[]): number[] {
  const LINEAR_PROBES = 9;
  let mask = 7;
  let table: Array<number | null> = new Array(8).fill(null);
  let fill = 0;
  let used = 0;

  const insertClean = (tbl: Array<number | null>, m: number, key: number) => {
    let perturb = key;
    let i = key & m;
    for (;;) {
      if (tbl[i] === null) {
        tbl[i] = key;
        return;
      }
      if (i + LINEAR_PROBES <= m) {
        for (let j = 1; j <= LINEAR_PROBES; j++) {
          if (tbl[i + j] === null) {
            tbl[i + j] = key;
            return;
          }
        }
      }
      perturb = Math.floor(perturb / 32);
      i = (i * 5 + 1 + perturb) & m;
    }
  };

  const resize = (minused: number) => {
    let newsize = 8;
    while (newsize <= minused) newsize <<= 1;
    const old = table;
    table = new Array(newsize).fill(null);
    mask = newsize - 1;
    for (const k of old) if (k !== null) insertClean(table, mask, k);
    fill = used;
  };

  for (const key of keys) {
    let perturb = key;
    let i = key & mask;
    let placed = false;
    let dup = false;
    outer: for (;;) {
      const probes = i + LINEAR_PROBES <= mask ? LINEAR_PROBES : 0;
      for (let j = 0; j <= probes; j++) {
        const e = table[i + j];
        if (e === null) {
          table[i + j] = key;
          placed = true;
          break outer;
        }
        if (e === key) {
          dup = true;
          break outer;
        }
      }
      perturb = Math.floor(perturb / 32);
      i = (i * 5 + 1 + perturb) & mask;
    }
    if (dup || !placed) continue;
    fill++;
    used++;
    if (fill * 5 >= mask * 3) resize(used > 50000 ? used * 2 : used * 4);
  }
  return table.filter((k): k is number => k !== null);
}

/**
 * pydantic-core's str -> int (lax mode) used for query and path parameters.
 * Returns null when the text is not an integer, 'size' when it is too long.
 */
export function pydanticStrToInt(raw: string): bigint | null | 'size' {
  const s = raw.trim();
  if (s.length > 4300) return 'size';
  const parse = (t: string): bigint | null => {
    if (s.length < 19) {
      if (!/^[+-]?[0-9]+$/.test(t)) return null;
      const v = BigInt(t);
      if (v > 9223372036854775807n || v < -9223372036854775808n) return null;
      return v;
    }
    if (!/^[+-]?[0-9](?:_?[0-9])*$/.test(t)) return null;
    return BigInt(t.replace(/_/g, ''));
  };
  const direct = parse(s);
  if (direct !== null) return direct;
  const dot = s.indexOf('.');
  if (dot >= 0 && /^0*$/.test(s.slice(dot + 1)) && dot > 0) return parse(s.slice(0, dot));
  return null;
}

export class PyTypeError extends Error {}
export class PyValueError extends Error {}

/** Python's built-in int() applied to a JSON value (used for JWT claims). */
export function pyInt(v: unknown): number {
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) throw new PyTypeError('cannot convert float');
    return Math.trunc(v);
  }
  if (typeof v === 'string') {
    const t = v.trim();
    if (!/^[+-]?[0-9](?:_?[0-9])*$/.test(t)) throw new PyValueError('invalid literal for int()');
    return Number(t.replace(/_/g, ''));
  }
  throw new PyTypeError('int() argument must be a string or a number');
}
