import { IncomingMessage } from 'http';
import { Req, Resp } from '../core/http';
import { CsrfState } from './csrf';
import type { DjangoHandler } from './handler';

/**
 * Per-request state of Django's handler (the WSGIRequest and what the
 * middleware keeps on it), attached to the Node request by the first Nest
 * middleware (WsgiRequestMiddleware).
 */
export class DjangoContext {
  /** request.META["CSRF_COOKIE"] and CSRF_COOKIE_NEEDS_UPDATE */
  readonly csrf = new CsrfState();
  /** corsheaders: CORS_URLS_REGEX matched path_info */
  corsEnabled = true;
  /**
   * Number of MIDDLEWARE entries whose process_response the answer passes:
   * an exception raised in process_request of entry i is converted to a
   * response by the wrapper around entry i, so entries i-1..0 see it; a
   * response returned by entry i is seen by entries i..0; anything from the
   * URL resolver or a view is seen by all of them.
   */
  depth = 0;
  /** A response was already written for this request. */
  finished = false;

  constructor(
    readonly req: Req,
    readonly handler: DjangoHandler,
  ) {}
}

const KEY = Symbol('django.request');

export function attachContext(msg: IncomingMessage, ctx: DjangoContext) {
  (msg as any)[KEY] = ctx;
}

export function contextOf(msg: IncomingMessage): DjangoContext | undefined {
  return (msg as any)[KEY];
}

/** A response produced outside a view (405 of ninja's PathView, CSRF 403 of process_view). */
export class ResponseException extends Error {
  constructor(readonly resp: Resp) {
    super(`response ${resp.status}`);
  }
}
