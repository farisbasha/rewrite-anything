import type { NextFunction, Request, RequestHandler, Response, Router } from 'express';
import { HttpError } from '../http/errors.js';

type Method = 'get' | 'post' | 'put' | 'delete';
const table: { method: Method; path: string }[] = [];

/** Registers a route and remembers it, so a known path with the wrong method answers 405 + Allow (Symfony routing). */
export function route(r: Router, method: Method, path: string, ...handlers: RequestHandler[]) {
  table.push({ method, path });
  r[method](path, ...handlers);
}

export function methodNotAllowed(r: Router) {
  const paths = [...new Set(table.map((t) => t.path))];
  for (const p of paths) {
    const allow: string[] = [];
    for (const t of table.filter((x) => x.path === p)) {
      allow.push(t.method.toUpperCase());
      if (t.method === 'get') allow.push('HEAD');
    }
    // Symfony's MethodNotAllowedHttpException message as Laravel renders it
    r.all(p, (req, _res, next) =>
      next(
        new HttpError(405, `The ${req.method} method is not supported for this route. Supported methods: ${allow.join(', ')}.`, {
          Allow: allow.join(', '),
        }),
      ),
    );
  }
}

/** `Illuminate\Routing\Router::$verbs`, the order Laravel lists the methods of an OPTIONS answer in. */
const verbs = ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'];

/** A registered path against a request path; `:name` is Laravel's `{name}` (one non-empty segment). */
function matches(pattern: string, path: string): boolean {
  const want = pattern.split('/');
  const got = path.split('/');
  return want.length === got.length && want.every((seg, i) => (seg.startsWith(':') ? got[i] !== '' : seg === got[i]));
}

/**
 * Laravel 9.17 `AbstractRouteCollection::handleMatchedRoute`: an OPTIONS request (not a preflight, `laravelFrame`
 * answers those) that no route takes, on a path some route takes with another verb, gets
 * `getRouteForMethods`' own route: `new Response('', 200, ['Allow' => implode(',', $methods)])`, with every verb of
 * `Router::$verbs` that any route matches the path with (`checkForAlternateVerbs`), so `/articles/feed` also lists
 * the verbs of `/articles/{slug}`. That route has no middleware (no `throttle`), and `Router::toResponse` runs
 * Symfony 6.0 `Response::prepare`, which gives an answer without a content type `text/html; charset=UTF-8`.
 * Mounted on `/api` before the `api` group, because Express's sub-routers answer OPTIONS themselves
 * (`text/plain`, `nosniff`, the methods as the body).
 */
export function optionsAnswer(req: Request, res: Response, next: NextFunction): void {
  if (req.method !== 'OPTIONS') return next();
  const path = req.path.replace(/\/+$/, '') || '/';
  const found = new Set<string>();
  for (const t of table) {
    if (!matches(t.path, path)) continue;
    found.add(t.method.toUpperCase());
    if (t.method === 'get') found.add('HEAD');
  }
  if (found.size === 0) return next();
  res.status(200);
  res.setHeader('Allow', verbs.filter((v) => found.has(v)).join(','));
  res.setHeader('Content-Type', 'text/html; charset=UTF-8');
  res.end();
}
