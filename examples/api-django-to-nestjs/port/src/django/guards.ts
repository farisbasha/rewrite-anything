import { CanActivate, ExecutionContext, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IncomingMessage } from 'http';
import { Http404 } from '../core/errors';
import { Resp } from '../core/http';
import { contextOf, ResponseException } from './context';
import { csrfProcessView } from './csrf';
import { UrlConf } from './urlconf';

/** ninja's PathView._not_allowed */
export function notAllowed(methods: string[]): Resp {
  const r = new Resp(405, 'Method not allowed');
  r.set('Allow', methods.join(', '));
  return r;
}

/**
 * Django resolves the path first and the view then looks at the method;
 * Express matches path and method together. Express serves HEAD with the GET
 * route, and lets a method fall through to a later route that has it (DELETE
 * /api/articles/feed would reach DELETE /api/articles/:slug). This guard runs
 * before every controller method and only lets it run when the first Django
 * pattern for path_info is this method's route and the PathView has the
 * request's method; otherwise ninja's 405 with Allow.
 */
@Injectable()
export class UrlResolverGuard implements CanActivate {
  constructor(private readonly urlconf: UrlConf) {}

  canActivate(context: ExecutionContext): boolean {
    const ctx = contextOf(context.switchToHttp().getRequest<IncomingMessage>())!;
    const pattern = this.urlconf.resolve(ctx.req.pathInfo);
    if (!pattern) throw new Http404();
    if (pattern.methods === null) return true;
    const route = this.urlconf.routeOf(context.getClass(), context.getHandler());
    if (pattern.route !== route || !pattern.methods.includes(ctx.req.method)) {
      throw new ResponseException(notAllowed(pattern.methods));
    }
    return true;
  }
}

const CSRF_EXEMPT = 'django:csrf_exempt';

/** django.views.decorators.csrf.csrf_exempt (ninja marks every operation view with it). */
export const CsrfExempt = () => SetMetadata(CSRF_EXEMPT, true);

/** CsrfViewMiddleware.process_view: views that are not csrf_exempt reject unsafe methods without a valid token. */
@Injectable()
export class CsrfViewGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    if (this.reflector.getAllAndOverride<boolean>(CSRF_EXEMPT, [context.getHandler(), context.getClass()])) return true;
    const ctx = contextOf(context.switchToHttp().getRequest<IncomingMessage>())!;
    const rejected = csrfProcessView(ctx.req);
    if (rejected) throw new ResponseException(rejected);
    return true;
  }
}
