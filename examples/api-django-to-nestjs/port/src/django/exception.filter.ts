import { ArgumentsHost, Catch, ExceptionFilter, Injectable, NotFoundException } from '@nestjs/common';
import { IncomingMessage, ServerResponse } from 'http';
import { Http404, SuspiciousOperation } from '../core/errors';
import { badRequestPage, notFoundPage, Resp, serverErrorPage } from '../core/http';
import { contextOf, ResponseException } from './context';
import { notAllowed } from './guards';
import { writeResponse } from './handler';
import { UrlConf } from './urlconf';

/**
 * What Django answers outside a view (BaseHandler + response_for_exception):
 * - Nest's not-found handler (no route for this path and method): the URL
 *   resolver decides, 405 with Allow when a ninja path matches, else the 404 page;
 * - Http404 (also the root view, ninja's default_home): the 404 page;
 * - SuspiciousOperation (DisallowedHost, RequestDataTooBig, TooManyFieldsSent): the 400 page;
 * - ResponseException: the ready response (ninja 405, CSRF 403);
 * - anything else: the 500 page.
 * The answer then passes the response phase of the middleware like any other.
 */
@Catch()
@Injectable()
export class DjangoExceptionFilter implements ExceptionFilter {
  constructor(private readonly urlconf: UrlConf) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const msg = http.getRequest<IncomingMessage>();
    const res = http.getResponse<ServerResponse>();
    const ctx = contextOf(msg);
    if (!ctx) {
      // The request could not even be read: a bare 500, as wsgiref would.
      console.error(exception);
      writeResponse(res, serverErrorPage(), (msg.method || 'GET').toUpperCase());
      return;
    }
    ctx.handler.finish(msg, res, this.toResponse(exception, ctx.req.pathInfo));
  }

  private toResponse(e: unknown, pathInfo: string): Resp {
    if (e instanceof ResponseException) return e.resp;
    if (e instanceof NotFoundException) {
      const pattern = this.urlconf.resolve(pathInfo);
      if (pattern && pattern.methods) return notAllowed(pattern.methods);
      return notFoundPage();
    }
    if (e instanceof Http404) return notFoundPage();
    if (e instanceof SuspiciousOperation) return badRequestPage();
    console.error(e);
    return serverErrorPage();
  }
}
