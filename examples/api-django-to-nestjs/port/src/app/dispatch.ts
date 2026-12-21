import { randomInt } from 'crypto';
import { isIPv6 } from 'net';
import { IncomingMessage, ServerResponse } from 'http';
import { Db } from '../core/db';
import { Http404, SuspiciousOperation } from '../core/errors';
import {
  badRequestPage,
  jsonResp,
  notFoundPage,
  parseQuery,
  pyQuote,
  readRequest,
  Req,
  Resp,
  serverErrorPage,
} from '../core/http';
import { AuthMode, Operation, runOperation } from '../api/ninja';
import * as accounts from '../api/accounts';
import * as articles from '../api/articles';
import * as comments from '../api/comments';
import * as jwtninja from '../api/jwtninja';
import { adminLoginPage, csrfFailurePage, swaggerPage } from './pages';

/**
 * Request pipeline of the reference project: Django's handler with the
 * MIDDLEWARE list of config/settings.py (Security, Session, Common, Csrf,
 * Auth, Messages, XFrameOptions, Cors, Common) and the URLconf of
 * config/urls.py (admin site, then the NinjaAPI urls).
 */

const ALLOWED_HOSTS = (process.env.ALLOWED_HOSTS ?? '127.0.0.1;localhost').split(';').filter((h) => h !== '');

// ---------------------------------------------------------------------------
// Headers helpers

/** django.utils.cache.patch_vary_headers */
function patchVary(resp: Resp, names: string[]) {
  const existing = (resp.get('Vary') || '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s !== '');
  if (existing.includes('*')) return;
  const lower = existing.map((s) => s.toLowerCase());
  for (const n of names) {
    if (n === '*') {
      resp.set('Vary', '*');
      return;
    }
    if (!lower.includes(n.toLowerCase())) {
      existing.push(n);
      lower.push(n.toLowerCase());
    }
  }
  resp.set('Vary', existing.join(', '));
}

const httpDate = (ms: number) => new Date(Math.floor(ms / 1000) * 1000).toUTCString();

/** django.utils.cache.add_never_cache_headers */
function neverCache(resp: Resp) {
  if (!resp.has('Expires')) resp.set('Expires', httpDate(Date.now()));
  resp.set('Cache-Control', 'max-age=0, no-cache, no-store, must-revalidate, private');
}

function redirect(status: 301 | 302, location: string): Resp {
  const r = new Resp(status, '');
  r.set('Location', location);
  return r;
}

// ---------------------------------------------------------------------------
// Host validation (HttpRequest.get_host)

function validHost(req: Req): boolean {
  const host = req.header('host');
  if (host === undefined) return false;
  const m = /^([a-z0-9.-]+|\[[a-f0-9]*:[a-f0-9.:]+\])(?::([0-9]+))?$/.exec(host.toLowerCase());
  if (!m || host.toLowerCase().endsWith('\n')) return false;
  let domain = m[1];
  if (domain.endsWith('.')) domain = domain.slice(0, -1);
  if (!domain) return false;
  return ALLOWED_HOSTS.some((p) => {
    const pattern = p.toLowerCase();
    if (pattern === '*') return true;
    if (pattern.startsWith('.')) return domain.endsWith(pattern) || domain === pattern.slice(1);
    return domain === pattern;
  });
}

// ---------------------------------------------------------------------------
// urllib.parse.urlsplit validity (only what CORS needs)

function pyUrlsplit(url: string): { scheme: string; netloc: string } | null {
  let u = url.replace(/^[\x00-\x20]+/, '').replace(/[\t\r\n]/g, '');
  let scheme = '';
  const i = u.indexOf(':');
  if (i > 0 && /^[A-Za-z]/.test(u) && /^[A-Za-z0-9+\-.]+$/.test(u.slice(0, i))) {
    scheme = u.slice(0, i).toLowerCase();
    u = u.slice(i + 1);
  }
  let netloc = '';
  if (u.startsWith('//')) {
    let end = u.length;
    for (const c of '/?#') {
      const w = u.indexOf(c, 2);
      if (w >= 0) end = Math.min(end, w);
    }
    netloc = u.slice(2, end);
    const hasL = netloc.includes('[');
    const hasR = netloc.includes(']');
    if (hasL !== hasR) return null;
    if (hasL && hasR) {
      const host = netloc.split('[')[1].split(']')[0];
      if (host.startsWith('v')) {
        if (!/^v[a-fA-F0-9]+\..+$/s.test(host)) return null;
      } else if (!isIPv6(host.split('%')[0])) return null;
    }
    if (!/^[\x00-\x7f]*$/.test(netloc)) {
      const n = netloc.replace(/[@:#?]/g, '');
      const n2 = n.normalize('NFKC');
      if (n !== n2 && /[/?#@:]/.test(n2)) return null;
    }
  }
  return { scheme, netloc };
}

// ---------------------------------------------------------------------------
// CSRF (django.middleware.csrf)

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

class CsrfState {
  /** request.META["CSRF_COOKIE"] */
  secret: string | null = null;
  needsUpdate = false;
}

/** CsrfViewMiddleware._get_secret: undefined = no cookie, Error = bad format. */
function csrfCookieSecret(req: Req): string | null | Error {
  const v = req.cookies.get('csrftoken');
  if (v === undefined) return null;
  const err = tokenFormatError(v);
  if (err) return new Error(err);
  return v.length === 64 ? unmaskToken(v) : v;
}

function csrfProcessRequest(req: Req): CsrfState {
  const st = new CsrfState();
  const s = csrfCookieSecret(req);
  if (s instanceof Error) {
    st.secret = randomCsrfString();
    st.needsUpdate = true;
  } else if (s !== null) st.secret = s;
  return st;
}

/** django.middleware.csrf.get_token */
function getToken(st: CsrfState): string {
  if (st.secret === null) st.secret = randomCsrfString();
  st.needsUpdate = true;
  return maskSecret(st.secret);
}

/** CsrfViewMiddleware.process_view for views that are not csrf_exempt. Returns a 403 page or null. */
function csrfProcessView(req: Req): Resp | null {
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

function setCsrfCookie(resp: Resp, secret: string) {
  const maxAge = 31449600;
  resp.cookies.push(`csrftoken=${secret}; expires=${httpDate(Date.now() + maxAge * 1000)}; Max-Age=${maxAge}; Path=/; SameSite=Lax`);
  patchVary(resp, ['Cookie']);
}

// ---------------------------------------------------------------------------
// URL table

interface NinjaPath {
  re: RegExp;
  names: string[];
  ops: Operation[];
}

const op = (method: string, auth: AuthMode, h: Operation['handler']): Operation => ({ method, auth, handler: h });

function route(pattern: string): { re: RegExp; names: string[] } {
  const names: string[] = [];
  const src = pattern
    .split(/(<[a-z_]+>)/)
    .map((part) => {
      const m = /^<([a-z_]+)>$/.exec(part);
      if (m) {
        names.push(m[1]);
        return '([^/]+)';
      }
      return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('');
  return { re: new RegExp(`^${src}$`), names };
}

function buildRoutes(db: Db): NinjaPath[] {
  const p = (pattern: string, ...ops: Operation[]): NinjaPath => ({ ...route(pattern), ops });
  return [
    p('api/users', op('POST', 'none', (r) => accounts.register(db, r))),
    p('api/users/login', op('POST', 'none', (r) => accounts.login(db, r))),
    p('api/user', op('GET', 'token', (r) => accounts.getUser(db, r)), op('PUT', 'token', (r) => accounts.putUser(db, r))),
    p('api/profiles/<username>', op('GET', 'token_pass', (r, a) => accounts.getProfile(db, r, a))),
    p(
      'api/profiles/<username>/follow',
      op('POST', 'token', (r, a) => accounts.follow(db, r, a)),
      op('DELETE', 'token', (r, a) => accounts.unfollow(db, r, a)),
    ),
    p(
      'api/articles/<slug>/favorite',
      op('POST', 'token', (r, a) => articles.favorite(db, r, a)),
      op('DELETE', 'token', (r, a) => articles.unfavorite(db, r, a)),
    ),
    p('api/articles/feed', op('GET', 'token', (r) => articles.feed(db, r))),
    p('api/articles', op('GET', 'none', (r) => articles.listArticles(db, r)), op('POST', 'token', (r) => articles.createArticle(db, r))),
    p(
      'api/articles/<slug>',
      op('GET', 'token_pass', (r, a) => articles.retrieveArticle(db, r, a)),
      op('DELETE', 'token', (r, a) => articles.destroyArticle(db, r, a)),
      op('PUT', 'token', (r, a) => articles.updateArticle(db, r, a)),
    ),
    p('api/tags', op('GET', 'none', () => articles.listTags(db))),
    p(
      'api/articles/<slug>/comments',
      op('GET', 'token_pass', (r, a) => comments.listComments(db, r, a)),
      op('POST', 'token', (r, a) => comments.createComment(db, r, a)),
    ),
    p('api/articles/<slug>/comments/<comment_id>', op('DELETE', 'token', (r, a) => comments.deleteComment(db, r, a))),
    p('auth/login/', op('POST', 'none', (r) => jwtninja.authLogin(db, r))),
    p('auth/refresh/', op('POST', 'none', (r) => jwtninja.authRefresh(db, r))),
    p('auth/sessions/', op('GET', 'jwt', (r) => jwtninja.authSessions(db, r))),
    p('auth/sessions/<session_id>/', op('DELETE', 'jwt', (r, a) => jwtninja.authRevokeSession(db, r, a))),
    p('auth/logout/', op('POST', 'jwt', (r) => jwtninja.authLogout(db, r))),
    p('auth/logout/all/', op('POST', 'jwt', (r) => jwtninja.authLogoutAll(db, r))),
  ];
}

type Resolved =
  | { kind: 'admin' }
  | { kind: 'openapi' }
  | { kind: 'docs' }
  | { kind: 'root' }
  | { kind: 'ninja'; path: NinjaPath; params: Record<string, string> };

/** URLResolver.resolve on path_info (after the leading "/"). */
function resolve(routes: NinjaPath[], pathInfo: string): Resolved | null {
  if (!pathInfo.startsWith('/')) return null;
  const path = pathInfo.slice(1);
  if (path.startsWith('admin/')) return { kind: 'admin' };
  if (path === 'openapi.json') return { kind: 'openapi' };
  if (path === 'docs') return { kind: 'docs' };
  for (const r of routes) {
    const m = r.re.exec(path);
    if (m) {
      const params: Record<string, string> = {};
      r.names.forEach((n, i) => (params[n] = m[i + 1]));
      return { kind: 'ninja', path: r, params };
    }
  }
  if (path === '') return { kind: 'root' };
  return null;
}

// ---------------------------------------------------------------------------
// Views outside the API

/** django.utils.http.url_has_allowed_host_and_scheme as used by LoginView. */
function safeRedirect(url: string, host: string): boolean {
  if (!url) return false;
  const check = (u: string) => {
    if (u.startsWith('///')) return false;
    const parts = pyUrlsplit(u);
    if (!parts) return false;
    if (!parts.netloc && parts.scheme) return false;
    if (/^\p{C}/u.test(u)) return false;
    return (!parts.scheme || parts.scheme === 'http' || parts.scheme === 'https') && (!parts.netloc || parts.netloc === host);
  };
  const u = url.trim();
  return check(u) && check(u.replace(/\\/g, '/'));
}

function adminView(req: Req, csrf: CsrfState): Resp {
  const sub = req.pathInfo.slice('/admin/'.length);
  // has_permission(): reading request.user loads the session.
  req.currentUser();
  if (sub === 'login/') {
    const q = req.query().map;
    const nextParam = q.get('next');
    let next = '/admin/';
    if (nextParam !== undefined) {
      const v = nextParam[nextParam.length - 1];
      next = safeRedirect(v, req.header('host') || '') ? v : '';
    }
    const resp = new Resp(200, adminLoginPage(req.fullPath(), next, getToken(csrf)));
    neverCache(resp);
    return resp;
  }
  let resp: Resp;
  if (req.pathInfo === '/admin/logout/') resp = redirect(302, '/admin/');
  else resp = redirect(302, '/admin/login/?next=' + pyQuote(req.fullPath(), '/'));
  if (sub !== 'jsi18n/') neverCache(resp);
  return resp;
}

function notAllowed(methods: string[]): Resp {
  const r = new Resp(405, 'Method not allowed');
  r.set('Allow', methods.join(', '));
  return r;
}

// ---------------------------------------------------------------------------
// Pipeline

export class Dispatcher {
  private readonly routes: NinjaPath[];

  constructor(private readonly db: Db) {
    this.routes = buildRoutes(db);
  }

  async handle(msg: IncomingMessage, res: ServerResponse): Promise<void> {
    let resp: Resp;
    let method = msg.method || 'GET';
    try {
      const req = await readRequest(msg);
      method = req.method;
      resp = await this.process(req);
    } catch (e) {
      console.error(e);
      resp = serverErrorPage();
    }
    this.write(res, resp, method);
  }

  private write(res: ServerResponse, resp: Resp, method: string) {
    res.statusCode = resp.status;
    for (const [k, v] of resp.headers()) res.setHeader(k, v);
    if (resp.cookies.length) res.setHeader('Set-Cookie', resp.cookies);
    if (!resp.has('Content-Length')) res.setHeader('Content-Length', String(resp.body.length));
    if (method === 'HEAD' || resp.status === 204 || resp.status === 304) res.end();
    else res.end(resp.body);
  }

  /** The middleware chain around the URL resolver. */
  async process(req: Req): Promise<Resp> {
    // CommonMiddleware.process_request: get_host() raises DisallowedHost.
    if (!validHost(req)) {
      const r = badRequestPage();
      this.sessionResponse(req, r);
      this.securityResponse(r);
      return r;
    }
    const csrf = csrfProcessRequest(req);
    const corsEnabled = (() => {
      const i = req.pathInfo.indexOf('\n');
      return i === -1 || i === req.pathInfo.length - 1;
    })();

    let resp: Resp;
    if (corsEnabled && req.method === 'OPTIONS' && req.header('access-control-request-method') !== undefined) {
      resp = new Resp(200, '');
      resp.set('Content-Length', '0');
    } else {
      resp = await this.view(req, csrf);
      resp = this.commonResponse(req, resp);
    }

    // CorsMiddleware
    if (corsEnabled) {
      patchVary(resp, ['origin']);
      const origin = req.header('origin');
      if (origin && pyUrlsplit(origin)) {
        resp.set('access-control-allow-origin', '*');
        if (req.method === 'OPTIONS') {
          resp.set('access-control-allow-headers', 'accept, authorization, content-type, user-agent, x-csrftoken, x-requested-with');
          resp.set('access-control-allow-methods', 'DELETE, GET, OPTIONS, PATCH, POST, PUT');
          resp.set('access-control-max-age', '86400');
        }
      }
    }
    // XFrameOptionsMiddleware
    if (!resp.has('X-Frame-Options')) resp.set('X-Frame-Options', 'DENY');
    // CsrfViewMiddleware.process_response
    if (csrf.needsUpdate && csrf.secret !== null) setCsrfCookie(resp, csrf.secret);
    // CommonMiddleware (outer instance)
    resp = this.commonResponse(req, resp);
    this.sessionResponse(req, resp);
    this.securityResponse(resp);
    return resp;
  }

  /** Resolver + view + response_for_exception. */
  private async view(req: Req, csrf: CsrfState): Promise<Resp> {
    try {
      const match = resolve(this.routes, req.pathInfo);
      if (!match) return notFoundPage();
      if (match.kind === 'ninja') {
        const operation = match.path.ops.find((o) => o.method === req.method);
        if (!operation) return notAllowed(match.path.ops.map((o) => o.method));
        return await runOperation(this.db, operation, req, match.params);
      }
      const rejected = csrfProcessView(req);
      if (rejected) return rejected;
      switch (match.kind) {
        case 'admin':
          return adminView(req, csrf);
        case 'docs':
          return new Resp(200, swaggerPage());
        case 'openapi':
          return jsonResp(200, OPENAPI_DOCUMENT);
        case 'root':
          throw new Http404();
      }
    } catch (e) {
      if (e instanceof Http404) return notFoundPage();
      if (e instanceof SuspiciousOperation) return badRequestPage();
      console.error(e);
      return serverErrorPage();
    }
  }

  /** CommonMiddleware.process_response: APPEND_SLASH redirect for 404s. */
  private commonResponse(req: Req, resp: Resp): Resp {
    if (resp.status !== 404) return resp;
    if (req.pathInfo.endsWith('/')) return resp;
    if (resolve(this.routes, req.pathInfo)) return resp;
    const withSlash = resolve(this.routes, req.pathInfo + '/');
    if (!withSlash) return resp;
    let location = req.fullPath(true);
    if (location.startsWith('//')) location = '/%2F' + location.slice(2);
    return redirect(301, location);
  }

  /** SessionMiddleware.process_response (no session is ever stored). */
  private sessionResponse(req: Req, resp: Resp) {
    const key = req.cookies.get('sessionid');
    const keyValid = key !== undefined && key.length >= 8;
    const empty = req.sessionAccessed ? true : !keyValid;
    if (key !== undefined && empty) {
      resp.cookies.push('sessionid=""; expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0; Path=/; SameSite=Lax');
      patchVary(resp, ['Cookie']);
    } else if (req.sessionAccessed) {
      patchVary(resp, ['Cookie']);
    }
  }

  /** SecurityMiddleware.process_response */
  private securityResponse(resp: Resp) {
    resp.setDefault('X-Content-Type-Options', 'nosniff');
    resp.setDefault('Referrer-Policy', 'same-origin');
    resp.setDefault('Cross-Origin-Opener-Policy', 'same-origin');
  }
}

/** Minimal stand-in for NinjaAPI.get_openapi_schema(). */
const OPENAPI_DOCUMENT = JSON.stringify({
  openapi: '3.1.0',
  info: { title: 'NinjaAPI', version: '1.0.0', description: '' },
  paths: {},
  components: { schemas: {} },
  servers: [],
});
