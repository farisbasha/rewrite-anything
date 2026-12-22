import { All, Controller } from '@nestjs/common';
import { Http404 } from '../core/errors';
import { jsonResp, pyQuote, Req, Resp } from '../core/http';
import { CsrfState, getToken } from '../django/csrf';
import { DjangoCsrf, DjangoRequest } from '../django/decorators';
import { neverCache, pyUrlsplit, redirect } from '../django/headers';
import { adminLoginPage, swaggerPage } from './pages';

/**
 * The views of config/urls.py that are not ninja operations: the admin site
 * and ninja's openapi.json / docs / default_home (functools.partial objects,
 * so not csrf_exempt: CsrfViewGuard applies). Django views take any method,
 * hence @All.
 */
@Controller()
export class SiteController {
  /** path("admin/", admin.site.urls): every path below resolves (catch_all_view). */
  @All('admin/{*rest}')
  admin(@DjangoRequest() req: Req, @DjangoCsrf() csrf: CsrfState): Resp {
    return adminView(req, csrf);
  }

  /** ninja/openapi/urls.py: openapi_json */
  @All('openapi.json')
  openapi(): Resp {
    return jsonResp(200, OPENAPI_DOCUMENT);
  }

  /** ninja/openapi/urls.py: openapi_view */
  @All('docs')
  docs(): Resp {
    return new Resp(200, swaggerPage());
  }

  /** ninja/openapi/urls.py: default_home raises Http404 (the HTML page, outside the API handlers). */
  @All('')
  root(): Resp {
    throw new Http404();
  }
}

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

/** AdminSite views for an anonymous user. */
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

/** Minimal stand-in for NinjaAPI.get_openapi_schema(). */
const OPENAPI_DOCUMENT = JSON.stringify({
  openapi: '3.1.0',
  info: { title: 'NinjaAPI', version: '1.0.0', description: '' },
  paths: {},
  components: { schemas: {} },
  servers: [],
});
