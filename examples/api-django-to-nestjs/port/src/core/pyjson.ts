/**
 * JSON reading and writing with the exact rules of Python's `json` module,
 * which is what the reference application uses for request bodies
 * (`json.loads(request.body)`) and for every JSON it emits (`json.dumps`).
 *
 * Parsed objects are returned as `Map` instances so that every key (including
 * "__proto__") is kept and key order follows Python's dict semantics.
 */

export class PyJsonError extends Error {}

export type PyValue = null | boolean | number | string | PyValue[] | Map<string, PyValue>;

/** Python's json.detect_encoding followed by bytes.decode(encoding, 'surrogatepass'). */
export function decodeJsonBytes(b: Buffer): string {
  const startsWith = (...bytes: number[]) => bytes.every((v, i) => b[i] === v);
  let enc: string;
  if (startsWith(0x00, 0x00, 0xfe, 0xff) || startsWith(0xff, 0xfe, 0x00, 0x00)) enc = 'utf-32';
  else if (startsWith(0xfe, 0xff) || startsWith(0xff, 0xfe)) enc = 'utf-16';
  else if (startsWith(0xef, 0xbb, 0xbf)) enc = 'utf-8-sig';
  else if (b.length >= 4) {
    if (!b[0]) enc = b[1] ? 'utf-16-be' : 'utf-32-be';
    else if (!b[1]) enc = b[2] || b[3] ? 'utf-16-le' : 'utf-32-le';
    else enc = 'utf-8';
  } else if (b.length === 2) {
    if (!b[0]) enc = 'utf-16-be';
    else if (!b[1]) enc = 'utf-16-le';
    else enc = 'utf-8';
  } else enc = 'utf-8';

  const td = (label: string, data: Uint8Array) => new TextDecoder(label, { fatal: true, ignoreBOM: true }).decode(data);
  try {
    switch (enc) {
      case 'utf-8':
        return td('utf-8', b);
      case 'utf-8-sig':
        return td('utf-8', b.subarray(3));
      case 'utf-16': {
        const le = b[0] === 0xff;
        return td(le ? 'utf-16le' : 'utf-16be', b.subarray(2));
      }
      case 'utf-16-le':
        return td('utf-16le', b);
      case 'utf-16-be':
        return td('utf-16be', b);
      case 'utf-32':
      case 'utf-32-le':
      case 'utf-32-be': {
        let data = b;
        let le = enc === 'utf-32-le';
        if (enc === 'utf-32') {
          le = b[0] === 0xff;
          data = b.subarray(4);
        }
        if (data.length % 4 !== 0) throw new PyJsonError('truncated data');
        let out = '';
        for (let i = 0; i < data.length; i += 4) {
          const cp = le ? data.readUInt32LE(i) : data.readUInt32BE(i);
          if (cp > 0x10ffff) throw new PyJsonError('code point not in range');
          out += String.fromCodePoint(cp);
        }
        return out;
      }
    }
  } catch (e) {
    throw new PyJsonError('cannot decode body');
  }
  throw new PyJsonError('unknown encoding');
}

const WS = new Set([' ', '\t', '\n', '\r']);

/** json.loads with Python's C scanner rules (NaN/Infinity accepted, strict control characters). */
export function pyJsonLoads(s: string): PyValue {
  let i = 0;
  const n = s.length;
  const skipWs = () => {
    while (i < n && WS.has(s[i])) i++;
  };
  const fail = (): never => {
    throw new PyJsonError('Expecting value');
  };

  const parseString = (): string => {
    // s[i] === '"'
    i++;
    let out = '';
    for (;;) {
      if (i >= n) fail();
      const c = s[i];
      if (c === '"') {
        i++;
        return out;
      }
      if (c === '\\') {
        i++;
        if (i >= n) fail();
        const e = s[i];
        switch (e) {
          case '"':
            out += '"';
            break;
          case '\\':
            out += '\\';
            break;
          case '/':
            out += '/';
            break;
          case 'b':
            out += '\b';
            break;
          case 'f':
            out += '\f';
            break;
          case 'n':
            out += '\n';
            break;
          case 'r':
            out += '\r';
            break;
          case 't':
            out += '\t';
            break;
          case 'u': {
            const hex = s.substr(i + 1, 4);
            if (!/^[0-9a-fA-F]{4}$/.test(hex)) fail();
            let cp = parseInt(hex, 16);
            i += 4;
            // Python joins a high surrogate with a following escaped low surrogate.
            if (cp >= 0xd800 && cp <= 0xdbff && s[i + 1] === '\\' && s[i + 2] === 'u') {
              const hex2 = s.substr(i + 3, 4);
              if (/^[0-9a-fA-F]{4}$/.test(hex2)) {
                const cp2 = parseInt(hex2, 16);
                if (cp2 >= 0xdc00 && cp2 <= 0xdfff) {
                  cp = 0x10000 + ((cp - 0xd800) << 10) + (cp2 - 0xdc00);
                  i += 6;
                }
              }
            }
            out += String.fromCodePoint(cp);
            break;
          }
          default:
            fail();
        }
        i++;
        continue;
      }
      if (c.charCodeAt(0) < 0x20) fail();
      out += c;
      i++;
    }
  };

  const numRe = /-?(?:0|[1-9][0-9]*)(\.[0-9]+)?([eE][-+]?[0-9]+)?/y;

  const parseValue = (): PyValue => {
    if (i >= n) fail();
    const c = s[i];
    if (c === '"') return parseString();
    if (c === '{') {
      i++;
      const obj = new Map<string, PyValue>();
      skipWs();
      if (s[i] === '}') {
        i++;
        return obj;
      }
      for (;;) {
        if (s[i] !== '"') fail();
        const key = parseString();
        skipWs();
        if (s[i] !== ':') fail();
        i++;
        skipWs();
        const v = parseValue();
        obj.set(key, v);
        skipWs();
        if (s[i] === '}') {
          i++;
          return obj;
        }
        if (s[i] !== ',') fail();
        i++;
        skipWs();
      }
    }
    if (c === '[') {
      i++;
      const arr: PyValue[] = [];
      skipWs();
      if (s[i] === ']') {
        i++;
        return arr;
      }
      for (;;) {
        arr.push(parseValue());
        skipWs();
        if (s[i] === ']') {
          i++;
          return arr;
        }
        if (s[i] !== ',') fail();
        i++;
        skipWs();
      }
    }
    if (s.startsWith('null', i)) {
      i += 4;
      return null;
    }
    if (s.startsWith('true', i)) {
      i += 4;
      return true;
    }
    if (s.startsWith('false', i)) {
      i += 5;
      return false;
    }
    numRe.lastIndex = i;
    const m = numRe.exec(s);
    if (m && m.index === i) {
      i += m[0].length;
      return Number(m[0]);
    }
    if (s.startsWith('NaN', i)) {
      i += 3;
      return NaN;
    }
    if (s.startsWith('Infinity', i)) {
      i += 8;
      return Infinity;
    }
    if (s.startsWith('-Infinity', i)) {
      i += 9;
      return -Infinity;
    }
    return fail();
  };

  skipWs();
  const v = parseValue();
  skipWs();
  if (i !== n) throw new PyJsonError('Extra data');
  return v;
}

export function isDict(v: unknown): v is Map<string, PyValue> {
  return v instanceof Map;
}

/** Python's json string encoder (ensure_ascii=True). */
export function pyJsonString(str: string): string {
  let out = '"';
  for (let k = 0; k < str.length; k++) {
    const ch = str[k];
    const code = str.charCodeAt(k);
    switch (ch) {
      case '"':
        out += '\\"';
        continue;
      case '\\':
        out += '\\\\';
        continue;
      case '\n':
        out += '\\n';
        continue;
      case '\r':
        out += '\\r';
        continue;
      case '\t':
        out += '\\t';
        continue;
      case '\b':
        out += '\\b';
        continue;
      case '\f':
        out += '\\f';
        continue;
    }
    if (code < 0x20 || code > 0x7e) {
      out += '\\u' + code.toString(16).padStart(4, '0');
    } else {
      out += ch;
    }
  }
  return out + '"';
}

/** json.dumps(value) with the default separators (", " and ": ") and ensure_ascii=True. */
export function pyJsonDumps(v: unknown): string {
  if (v === null || v === undefined) return 'null';
  if (v === true) return 'true';
  if (v === false) return 'false';
  if (typeof v === 'number') {
    if (Number.isNaN(v)) return 'NaN';
    if (v === Infinity) return 'Infinity';
    if (v === -Infinity) return '-Infinity';
    return String(v);
  }
  if (typeof v === 'bigint') return v.toString();
  if (typeof v === 'string') return pyJsonString(v);
  if (Array.isArray(v)) return '[' + v.map((x) => pyJsonDumps(x)).join(', ') + ']';
  if (v instanceof Map) {
    return '{' + [...v.entries()].map(([k, x]) => pyJsonString(String(k)) + ': ' + pyJsonDumps(x)).join(', ') + '}';
  }
  if (typeof v === 'object') {
    return (
      '{' +
      Object.entries(v as Record<string, unknown>)
        .map(([k, x]) => pyJsonString(k) + ': ' + pyJsonDumps(x))
        .join(', ') +
      '}'
    );
  }
  return pyJsonString(String(v));
}
