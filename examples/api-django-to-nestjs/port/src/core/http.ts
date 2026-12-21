import { IncomingMessage } from 'http';

// ---------------------------------------------------------------------------
// Responses

export class Resp {
  status: number;
  private hdrs: Array<[string, string]> = [];
  cookies: string[] = [];
  body: Buffer;

  constructor(status: number, body: Buffer | string = '', contentType: string | null = 'text/html; charset=utf-8') {
    this.status = status;
    this.body = typeof body === 'string' ? Buffer.from(body, 'utf8') : body;
    if (contentType !== null) this.set('Content-Type', contentType);
  }

  get(name: string): string | undefined {
    const l = name.toLowerCase();
    const h = this.hdrs.find(([k]) => k.toLowerCase() === l);
    return h ? h[1] : undefined;
  }

  has(name: string): boolean {
    return this.get(name) !== undefined;
  }

  set(name: string, value: string): this {
    const l = name.toLowerCase();
    const idx = this.hdrs.findIndex(([k]) => k.toLowerCase() === l);
    if (idx >= 0) this.hdrs[idx] = [this.hdrs[idx][0], value];
    else this.hdrs.push([name, value]);
    return this;
  }

  setDefault(name: string, value: string): this {
    if (!this.has(name)) this.set(name, value);
    return this;
  }

  headers(): Array<[string, string]> {
    return this.hdrs;
  }
}

/** Django's ERROR_PAGE_TEMPLATE (django/views/defaults.py). */
export function errorPage(title: string, details: string): string {
  return `
<!doctype html>
<html lang="en">
<head>
  <title>${title}</title>
</head>
<body>
  <h1>${title}</h1><p>${details}</p>
</body>
</html>
`;
}

export const notFoundPage = () =>
  new Resp(404, errorPage('Not Found', 'The requested resource was not found on this server.'));
export const serverErrorPage = () => new Resp(500, errorPage('Server Error (500)', ''));
export const badRequestPage = () => new Resp(400, errorPage('Bad Request (400)', ''));

export function jsonResp(status: number, json: string, contentType = 'application/json; charset=utf-8'): Resp {
  return new Resp(status, json, contentType);
}

// ---------------------------------------------------------------------------
// Percent-encoding helpers mirroring urllib.parse.quote.

const ALWAYS_SAFE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_.-~';

export function pyQuote(s: string, safe = '/'): string {
  const ok = new Set((ALWAYS_SAFE + safe).split(''));
  let out = '';
  for (const b of Buffer.from(s, 'utf8')) {
    const ch = String.fromCharCode(b);
    if (b < 0x80 && ok.has(ch)) out += ch;
    else out += '%' + b.toString(16).toUpperCase().padStart(2, '0');
  }
  return out;
}

/** django.utils.encoding.escape_uri_path */
export const escapeUriPath = (p: string) => pyQuote(p, "/:@&+$,-_.!~*'()");
/** django.utils.encoding.iri_to_uri */
export const iriToUri = (s: string) => pyQuote(s, "/#%[]=:;$&()+,!?*@'~");

/** urllib.parse.unquote_to_bytes */
export function unquoteToBytes(s: string | Buffer): Buffer {
  const src = typeof s === 'string' ? Buffer.from(s, 'utf8') : s;
  const out: number[] = [];
  for (let i = 0; i < src.length; i++) {
    const b = src[i];
    if (b === 0x25 && i + 2 < src.length && isHex(src[i + 1]) && isHex(src[i + 2])) {
      out.push(parseInt(String.fromCharCode(src[i + 1], src[i + 2]), 16));
      i += 2;
    } else out.push(b);
  }
  return Buffer.from(out);
}

function isHex(b: number | undefined): boolean {
  return b !== undefined && ((b >= 0x30 && b <= 0x39) || (b >= 0x41 && b <= 0x46) || (b >= 0x61 && b <= 0x66));
}

/**
 * Decode UTF-8, re-percent-encoding invalid byte sequences
 * (django.utils.encoding.repercent_broken_unicode).
 */
export function decodeRepercent(buf: Buffer): string {
  let out = '';
  let i = 0;
  while (i < buf.length) {
    const b = buf[i];
    let len = 0;
    if (b < 0x80) len = 1;
    else if (b >= 0xc2 && b <= 0xdf) len = 2;
    else if (b >= 0xe0 && b <= 0xef) len = 3;
    else if (b >= 0xf0 && b <= 0xf4) len = 4;
    let ok = len > 0 && i + len <= buf.length;
    if (ok && len > 1) {
      for (let k = 1; k < len; k++) if ((buf[i + k] & 0xc0) !== 0x80) ok = false;
      if (ok && len === 3) {
        const b1 = buf[i + 1];
        if ((b === 0xe0 && b1 < 0xa0) || (b === 0xed && b1 >= 0xa0)) ok = false;
      }
      if (ok && len === 4) {
        const b1 = buf[i + 1];
        if ((b === 0xf0 && b1 < 0x90) || (b === 0xf4 && b1 >= 0x90)) ok = false;
      }
    }
    if (ok) {
      out += buf.subarray(i, i + len).toString('utf8');
      i += len;
    } else {
      out += '%' + b.toString(16).toUpperCase().padStart(2, '0');
      i += 1;
    }
  }
  return out;
}

function decodeReplace(buf: Buffer): string {
  return new TextDecoder('utf-8', { fatal: false }).decode(buf);
}

/** QueryDict(query_string): urllib.parse.parse_qsl(keep_blank_values=True), values kept as lists. */
export function parseQuery(qs: string): { map: Map<string, string[]>; fieldCount: number } {
  const map = new Map<string, string[]>();
  const fieldCount = qs ? qs.split('&').length : 0;
  if (!qs) return { map, fieldCount };
  for (const part of qs.split('&')) {
    if (!part) continue;
    const eq = part.indexOf('=');
    const rawK = eq >= 0 ? part.slice(0, eq) : part;
    const rawV = eq >= 0 ? part.slice(eq + 1) : '';
    const k = decodeReplace(unquoteToBytes(rawK.replace(/\+/g, ' ')));
    const v = decodeReplace(unquoteToBytes(rawV.replace(/\+/g, ' ')));
    const list = map.get(k);
    if (list) list.push(v);
    else map.set(k, [v]);
  }
  return { map, fieldCount };
}

/** django.http.cookie.parse_cookie */
export function parseCookies(header: string | undefined): Map<string, string> {
  const out = new Map<string, string>();
  if (!header) return out;
  for (const chunk of header.split(';')) {
    let key: string;
    let val: string;
    const eq = chunk.indexOf('=');
    if (eq >= 0) {
      key = chunk.slice(0, eq);
      val = chunk.slice(eq + 1);
    } else {
      key = '';
      val = chunk;
    }
    key = key.trim();
    val = val.trim();
    if (key || val) out.set(key, unquoteCookie(val));
  }
  return out;
}

function unquoteCookie(v: string): string {
  if (v.length < 2 || v[0] !== '"' || v[v.length - 1] !== '"') return v;
  v = v.slice(1, -1);
  return v.replace(/\\([0-3][0-7][0-7])|\\(.)/g, (_m, oct, ch) => (oct ? String.fromCharCode(parseInt(oct, 8)) : ch));
}

// ---------------------------------------------------------------------------
// Requests

export interface AuthUser {
  id: number;
  password: string;
  last_login: string | null;
  is_superuser: boolean;
  is_staff: boolean;
  is_active: boolean;
  date_joined: string;
  email: string;
  username: string;
  bio: string;
  image: string | null;
}

export interface SessionRow {
  id: string;
  user_id: number;
  [k: string]: unknown;
}

export class Req {
  method = 'GET';
  pathInfo = '/';
  queryString = '';
  headers: Record<string, string> = Object.create(null);
  cookies = new Map<string, string>();
  body: Buffer = Buffer.alloc(0);
  remoteAddr = '127.0.0.1';
  /** request.session was read (SessionMiddleware adds "Vary: Cookie"). */
  sessionAccessed = false;
  /** request.user explicitly set by an auth class; null means AnonymousUser. */
  user: AuthUser | null | undefined = undefined;
  session: SessionRow | null = null;
  private queryCache: ReturnType<typeof parseQuery> | null = null;

  get path(): string {
    return this.pathInfo;
  }

  header(name: string): string | undefined {
    return this.headers[name.toLowerCase()];
  }

  query() {
    if (!this.queryCache) this.queryCache = parseQuery(this.queryString);
    return this.queryCache;
  }

  /** The lazy request.user of AuthenticationMiddleware: reading it loads the session. */
  currentUser(): AuthUser | null {
    if (this.user === undefined) {
      this.sessionAccessed = true;
      return null;
    }
    return this.user;
  }

  /** HttpRequest.get_full_path() */
  fullPath(forceAppendSlash = false): string {
    let p = escapeUriPath(this.path);
    if (forceAppendSlash && !p.endsWith('/')) p += '/';
    if (this.queryString) p += '?' + iriToUri(this.queryString);
    return p;
  }
}

export async function readRequest(msg: IncomingMessage): Promise<Req> {
  const req = new Req();
  req.method = (msg.method || 'GET').toUpperCase();
  // wsgiref: values stripped, repeated headers joined with ","; Content-Type and
  // Content-Length keep their first value; runserver drops names containing "_".
  const raw = msg.rawHeaders;
  for (let i = 0; i + 1 < raw.length; i += 2) {
    const k = raw[i].toLowerCase();
    if (k.includes('_')) continue;
    const v = raw[i + 1].replace(/^[ \t\r\n\f\v]+|[ \t\r\n\f\v]+$/g, '');
    if (k in req.headers) {
      if (k === 'content-type' || k === 'content-length') continue;
      req.headers[k] += ',' + v;
    } else req.headers[k] = v;
  }

  let target = msg.url || '/';
  if (target.startsWith('//')) target = '/' + target.replace(/^\/+/, '');
  const q = target.indexOf('?');
  const rawPath = q >= 0 ? target.slice(0, q) : target;
  const rawQuery = Buffer.from(q >= 0 ? target.slice(q + 1) : '', 'latin1');
  try {
    req.queryString = new TextDecoder('utf-8', { fatal: true }).decode(rawQuery);
  } catch {
    req.queryString = rawQuery.toString('latin1');
  }
  // wsgiref: unquote(path, 'iso-8859-1'), then Django re-decodes the bytes as UTF-8.
  req.pathInfo = decodeRepercent(unquoteToBytes(Buffer.from(rawPath, 'latin1'))) || '/';

  req.cookies = parseCookies(req.headers['cookie']);
  let addr = msg.socket.remoteAddress || '127.0.0.1';
  if (addr.startsWith('::ffff:')) addr = addr.slice(7);
  req.remoteAddr = addr;

  const chunks: Buffer[] = [];
  for await (const c of msg) chunks.push(c as Buffer);
  const all = Buffer.concat(chunks);
  // runserver reads exactly CONTENT_LENGTH bytes (0 when absent or invalid).
  const clRaw = req.headers['content-length'];
  let cl = 0;
  if (clRaw !== undefined && /^\s*[+-]?\d+\s*$/.test(clRaw)) cl = Math.max(0, parseInt(clRaw, 10));
  req.body = all.subarray(0, cl);
  return req;
}
