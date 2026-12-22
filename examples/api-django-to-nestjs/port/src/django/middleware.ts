import { Req, Resp } from '../core/http';
import { SuspiciousOperation } from '../core/errors';
import { DjangoContext } from './context';
import { csrfProcessRequest, setCsrfCookie } from './csrf';
import { patchVary, pyUrlsplit, redirect } from './headers';
import { UrlConf } from './urlconf';

/**
 * settings.MIDDLEWARE of config/settings.py, one object per entry with the
 * hooks Django calls: process_request (may return a response or raise) and
 * process_response. The request phases run as Nest middleware
 * (DjangoHandler.requestPhase, mounted in AppModule.configure); the response
 * phases run in DjangoHandler.finish for every answer.
 */
export interface DjangoMiddleware {
  readonly name: string;
  processRequest?(ctx: DjangoContext): Resp | null;
  processResponse?(ctx: DjangoContext, resp: Resp): Resp;
}

const ALLOWED_HOSTS = (process.env.ALLOWED_HOSTS ?? '127.0.0.1;localhost').split(';').filter((h) => h !== '');

/** django.core.exceptions.DisallowedHost */
export class DisallowedHost extends SuspiciousOperation {}

/** HttpRequest.get_host() validation (split_domain_port + validate_host). */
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

/** django.middleware.security.SecurityMiddleware (SECURE_SSL_REDIRECT off: no request hook). */
const securityMiddleware: DjangoMiddleware = {
  name: 'SecurityMiddleware',
  processResponse(_ctx, resp) {
    resp.setDefault('X-Content-Type-Options', 'nosniff');
    resp.setDefault('Referrer-Policy', 'same-origin');
    resp.setDefault('Cross-Origin-Opener-Policy', 'same-origin');
    return resp;
  },
};

/** django.contrib.sessions.middleware.SessionMiddleware (the session is lazy; none is ever stored). */
const sessionMiddleware: DjangoMiddleware = {
  name: 'SessionMiddleware',
  processResponse(ctx, resp) {
    const req = ctx.req;
    const key = req.cookies.get('sessionid');
    const keyValid = key !== undefined && key.length >= 8;
    const empty = req.sessionAccessed ? true : !keyValid;
    if (key !== undefined && empty) {
      resp.cookies.push('sessionid=""; expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0; Path=/; SameSite=Lax');
      patchVary(resp, ['Cookie']);
    } else if (req.sessionAccessed) {
      patchVary(resp, ['Cookie']);
    }
    return resp;
  },
};

/** django.middleware.common.CommonMiddleware (listed twice in settings.MIDDLEWARE). */
function commonMiddleware(urlconf: UrlConf): DjangoMiddleware {
  return {
    name: 'CommonMiddleware',
    processRequest(ctx) {
      // get_host() raises DisallowedHost (answered with the 400 page).
      if (!validHost(ctx.req)) throw new DisallowedHost('Invalid HTTP_HOST header');
      return null;
    },
    processResponse(ctx, resp) {
      // APPEND_SLASH: a 404 for a path that resolves with a trailing slash.
      const req = ctx.req;
      if (resp.status !== 404) return resp;
      if (req.pathInfo.endsWith('/')) return resp;
      if (urlconf.resolve(req.pathInfo)) return resp;
      if (!urlconf.resolve(req.pathInfo + '/')) return resp;
      let location = req.fullPath(true);
      if (location.startsWith('//')) location = '/%2F' + location.slice(2);
      return redirect(301, location);
    },
  };
}

/** django.middleware.csrf.CsrfViewMiddleware (process_view runs as CsrfViewGuard). */
const csrfMiddleware: DjangoMiddleware = {
  name: 'CsrfViewMiddleware',
  processRequest(ctx) {
    csrfProcessRequest(ctx.req, ctx.csrf);
    return null;
  },
  processResponse(ctx, resp) {
    if (ctx.csrf.needsUpdate && ctx.csrf.secret !== null) setCsrfCookie(resp, ctx.csrf.secret);
    return resp;
  },
};

/** django.contrib.auth.middleware.AuthenticationMiddleware: request.user is lazy (Req.currentUser). */
const authenticationMiddleware: DjangoMiddleware = { name: 'AuthenticationMiddleware' };

/** django.contrib.messages.middleware.MessageMiddleware: no message is ever stored. */
const messageMiddleware: DjangoMiddleware = { name: 'MessageMiddleware' };

/** django.middleware.clickjacking.XFrameOptionsMiddleware */
const xFrameOptionsMiddleware: DjangoMiddleware = {
  name: 'XFrameOptionsMiddleware',
  processResponse(_ctx, resp) {
    if (!resp.has('X-Frame-Options')) resp.set('X-Frame-Options', 'DENY');
    return resp;
  },
};

/** corsheaders.middleware.CorsMiddleware with CORS_ORIGIN_ALLOW_ALL and CORS_URLS_REGEX "^.*$". */
const corsMiddleware: DjangoMiddleware = {
  name: 'CorsMiddleware',
  processRequest(ctx) {
    const req = ctx.req;
    // re.match("^.*$", path_info): "." stops at a newline, "$" only matches before a final one.
    const i = req.pathInfo.indexOf('\n');
    ctx.corsEnabled = i === -1 || i === req.pathInfo.length - 1;
    if (ctx.corsEnabled && req.method === 'OPTIONS' && req.header('access-control-request-method') !== undefined) {
      const resp = new Resp(200, '');
      resp.set('Content-Length', '0');
      return resp;
    }
    return null;
  },
  processResponse(ctx, resp) {
    if (!ctx.corsEnabled) return resp;
    const req = ctx.req;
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
    return resp;
  },
};

/** settings.MIDDLEWARE, in order. */
export function settingsMiddleware(urlconf: UrlConf): DjangoMiddleware[] {
  return [
    securityMiddleware,
    sessionMiddleware,
    commonMiddleware(urlconf),
    csrfMiddleware,
    authenticationMiddleware,
    messageMiddleware,
    xFrameOptionsMiddleware,
    corsMiddleware,
    commonMiddleware(urlconf),
  ];
}
