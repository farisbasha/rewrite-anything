import { randomInt } from 'crypto';
import { parseQuery, Req, Resp } from '../core/http';
import { csrfFailurePage } from '../app/pages';
import { httpDate, patchVary } from './headers';

/** django.middleware.csrf */

const CSRF_CHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function randomCsrfString(): string {
  let s = '';
  for (let i = 0; i < 32; i++) s += CSRF_CHARS[randomInt(CSRF_CHARS.length)];
  return s;
}

function maskSecret(secret: string): string {
  const mask = randomCsrfString();
  let cipher = '';
  for (let i = 0; i < 32; i++) {
    cipher += CSRF_CHARS[(CSRF_CHARS.indexOf(secret[i]) + CSRF_CHARS.indexOf(mask[i])) % CSRF_CHARS.length];
  }
  return mask + cipher;
}

function unmaskToken(token: string): string {
  const mask = token.slice(0, 32);
  const cipher = token.slice(32);
  let secret = '';
  for (let i = 0; i < 32; i++) {
    let x = CSRF_CHARS.indexOf(cipher[i]) - CSRF_CHARS.indexOf(mask[i]);
    if (x < 0) x += CSRF_CHARS.length;
    secret += CSRF_CHARS[x];
  }
  return secret;
}

function tokenFormatError(token: string): string | null {
  const n = Array.from(token).length;
  if (n !== 64 && n !== 32) return 'has incorrect length';
  if (/[^a-zA-Z0-9]/.test(token)) return 'has invalid characters';
  return null;
}

export class CsrfState {
  /** request.META["CSRF_COOKIE"] */
  secret: string | null = null;
  needsUpdate = false;
}

/** CsrfViewMiddleware._get_secret: null = no cookie, Error = bad format. */
function csrfCookieSecret(req: Req): string | null | Error {
  const v = req.cookies.get('csrftoken');
  if (v === undefined) return null;
  const err = tokenFormatError(v);
  if (err) return new Error(err);
  return v.length === 64 ? unmaskToken(v) : v;
}

/** CsrfViewMiddleware.process_request */
export function csrfProcessRequest(req: Req, st: CsrfState) {
  const s = csrfCookieSecret(req);
  if (s instanceof Error) {
    st.secret = randomCsrfString();
    st.needsUpdate = true;
  } else if (s !== null) st.secret = s;
}

/** django.middleware.csrf.get_token */
export function getToken(st: CsrfState): string {
  if (st.secret === null) st.secret = randomCsrfString();
  st.needsUpdate = true;
  return maskSecret(st.secret);
}

/** CsrfViewMiddleware.process_view for views that are not csrf_exempt. Returns a 403 page or null. */
export function csrfProcessView(req: Req): Resp | null {
  if (['GET', 'HEAD', 'OPTIONS', 'TRACE'].includes(req.method)) return null;
  const reject = (noCookie: boolean) => new Resp(403, csrfFailurePage(noCookie));
  const origin = req.header('origin');
  if (origin !== undefined) {
    const good = 'http://' + (req.header('host') || '');
    if (origin !== good) return reject(false);
  }
  const secret = csrfCookieSecret(req);
  if (secret instanceof Error) return reject(false);
  if (secret === null) return reject(true);
  let token = '';
  if (req.method === 'POST' && (req.header('content-type') || '').split(';')[0].trim().toLowerCase() === 'application/x-www-form-urlencoded') {
    const form = parseQuery(req.body.toString('latin1'));
    const v = form.map.get('csrfmiddlewaretoken');
    if (v) token = Buffer.from(v[v.length - 1], 'latin1').toString('utf8');
  }
  if (token === '') {
    const h = req.header('x-csrftoken');
    if (h === undefined) return reject(false);
    token = h;
  }
  if (tokenFormatError(token)) return reject(false);
  const given = token.length === 64 ? unmaskToken(token) : token;
  if (given !== secret) return reject(false);
  return null;
}

/** CsrfViewMiddleware._set_csrf_cookie */
export function setCsrfCookie(resp: Resp, secret: string) {
  const maxAge = 31449600;
  resp.cookies.push(`csrftoken=${secret}; expires=${httpDate(Date.now() + maxAge * 1000)}; Max-Age=${maxAge}; Path=/; SameSite=Lax`);
  patchVary(resp, ['Cookie']);
}
