import { Injectable } from '@nestjs/common';
import { ExpressAdapter } from '@nestjs/platform-express';
import { IncomingMessage, ServerResponse } from 'http';
import { readRequest, Resp } from '../core/http';
import { attachContext, contextOf, DjangoContext } from './context';
import { DjangoMiddleware, settingsMiddleware } from './middleware';
import { UrlConf } from './urlconf';

type Next = (err?: unknown) => void;
export type NestFunctionalMiddleware = (req: IncomingMessage, res: ServerResponse, next: Next) => Promise<void> | void;

/**
 * Django's request handler around Nest's router: builds the WSGIRequest,
 * runs the request phase of settings.MIDDLEWARE as Nest middleware and the
 * response phase of every answer (controller result, exception filter,
 * middleware short-circuit) in `finish`, which also writes it.
 */
@Injectable()
export class DjangoHandler {
  readonly middleware: DjangoMiddleware[];

  constructor(readonly urlconf: UrlConf) {
    this.middleware = settingsMiddleware(urlconf);
  }

  /**
   * WSGIHandler / runserver: read the request the way wsgiref and WSGIRequest
   * do (headers, path_info, the body as exactly Content-Length bytes), then
   * hand Express a URL built from path_info so that Nest's router segments
   * and decodes it like Django's resolver does (an encoded "%2F" is a "/",
   * broken UTF-8 stays percent-encoded text, no 400 for undecodable params).
   */
  wsgiRequest(): NestFunctionalMiddleware {
    const handler = this;
    return async function WSGIHandler(msg, _res, next) {
      const req = await readRequest(msg);
      attachContext(msg, new DjangoContext(req, handler));
      msg.url = req.pathInfo
        .split('/')
        .map((segment) => encodeURIComponent(segment))
        .join('/');
      next();
    };
  }

  /** The request phase of settings.MIDDLEWARE[index], as a Nest middleware. */
  requestPhase(index: number): NestFunctionalMiddleware {
    const mw = this.middleware[index];
    const handler = this;
    const fn: NestFunctionalMiddleware = (msg, res, next) => {
      const ctx = contextOf(msg)!;
      // An exception raised here is answered past the entries before this one.
      ctx.depth = index;
      const resp = mw.processRequest ? mw.processRequest(ctx) : null;
      ctx.depth = index + 1;
      if (resp) {
        handler.finish(msg, res, resp);
        return;
      }
      next();
    };
    Object.defineProperty(fn, 'name', { value: mw.name });
    return fn;
  }

  /** The response phase (process_response of the entries the answer passes, innermost first), then the write. */
  finish(msg: IncomingMessage, res: ServerResponse, resp: Resp) {
    const ctx = contextOf(msg);
    if (ctx) {
      if (ctx.finished) return;
      ctx.finished = true;
      for (let i = ctx.depth - 1; i >= 0; i--) {
        const mw = this.middleware[i];
        if (mw.processResponse) resp = mw.processResponse(ctx, resp);
      }
    }
    try {
      writeResponse(res, resp, ctx ? ctx.req.method : (msg.method || 'GET').toUpperCase());
    } catch (err) {
      // A header Node refuses to send: an empty 500, as before.
      console.error(err);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.end();
      }
    }
  }
}

/** WSGI write: status, headers in order, cookies, Content-Length; no body for HEAD/204/304. */
export function writeResponse(res: ServerResponse, resp: Resp, method: string) {
  if (res.headersSent) return;
  res.statusCode = resp.status;
  for (const [k, v] of resp.headers()) res.setHeader(k, v);
  if (resp.cookies.length) res.setHeader('Set-Cookie', resp.cookies);
  if (!resp.has('Content-Length')) res.setHeader('Content-Length', String(resp.body.length));
  if (method === 'HEAD' || resp.status === 204 || resp.status === 304) res.end();
  else res.end(resp.body);
}

/**
 * Nest's HTTP adapter with one change: a controller returns a `Resp` (status,
 * headers, cookies, body set by the view), and `reply` hands it to the
 * response phase and writes it as is, instead of Express's res.send/res.json
 * (which would add the @Post default 201, a Content-Type, an ETag or a 304
 * for a conditional request, none of which Django does).
 */
export class DjangoExpressAdapter extends ExpressAdapter {
  reply(response: any, body: any, statusCode?: number) {
    if (body instanceof Resp) {
      const msg: IncomingMessage = response.req;
      const ctx = contextOf(msg);
      if (ctx) return ctx.handler.finish(msg, response, body);
      return writeResponse(response, body, (msg.method || 'GET').toUpperCase());
    }
    return super.reply(response, body, statusCode);
  }
}
