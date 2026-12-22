import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { IncomingMessage } from 'http';
import { contextOf } from './context';

/** The WSGIRequest (core/http.ts Req) of this request. */
export const DjangoRequest = createParamDecorator((_data: unknown, context: ExecutionContext) => {
  return contextOf(context.switchToHttp().getRequest<IncomingMessage>())!.req;
});

/** The CSRF state CsrfViewMiddleware keeps on the request (request.META["CSRF_COOKIE"]). */
export const DjangoCsrf = createParamDecorator((_data: unknown, context: ExecutionContext) => {
  return contextOf(context.switchToHttp().getRequest<IncomingMessage>())!.csrf;
});

/**
 * A route that ends with "/" (jwt-ninja's "auth/login/" ...). Nest's
 * RoutePathFactory strips one trailing slash from every route path; with
 * strict routing that would serve "/auth/login" instead of "/auth/login/".
 * Doubling the slash leaves exactly the Django route after that strip.
 */
export const withSlash = (path: string) => (path.endsWith('/') ? path + '/' : path);
