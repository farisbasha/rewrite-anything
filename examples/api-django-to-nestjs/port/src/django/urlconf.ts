import { RequestMethod, Type } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';

/**
 * Django's URL resolver (URLResolver.resolve over request.path_info), built
 * from the @Controller/@Get/@Post/... metadata of the controllers, in the
 * order they are registered (the order of config/urls.py and of the ninja
 * routers). Nest's router dispatches the request; this table answers what
 * Express cannot: which pattern Django matches first (for ninja's 405 and
 * its Allow header) and whether a path resolves at all (APPEND_SLASH).
 */
export interface UrlPattern {
  /** The route as Nest registers it, e.g. "/api/articles/:slug". */
  route: string;
  /** Equivalent of the Django pattern over path_info (":x" = the str converter "[^/]+"). */
  regex: RegExp;
  /** Methods of the ninja PathView in definition order; null = a plain Django view that takes any method. */
  methods: string[] | null;
}

const stripEndSlash = (p: string) => (p.endsWith('/') ? p.slice(0, -1) : p);
const addLeadingSlash = (p: string) => (p.startsWith('/') ? p : '/' + p);

/** The path Nest's RoutePathFactory builds from a controller and a method path. */
export function nestRoute(controllerPath: string | undefined, methodPath: string | undefined): string {
  let p = '';
  if (controllerPath) p = stripEndSlash(p) + addLeadingSlash(controllerPath);
  if (methodPath) p = stripEndSlash(p) + addLeadingSlash(methodPath);
  p = addLeadingSlash(p || '/');
  return p !== '/' ? stripEndSlash(p) : p;
}

/** Turn the path-to-regexp syntax used by the controllers into the Django-equivalent regex. */
function routeRegex(route: string): RegExp {
  let src = '';
  let i = 0;
  while (i < route.length) {
    const rest = route.slice(i);
    let m: RegExpExecArray | null;
    if ((m = /^:[A-Za-z_$][A-Za-z0-9_$]*/.exec(rest))) {
      // Django's default "str" converter (ninja turns "{slug}" into "<slug>").
      src += '([^/]+)';
      i += m[0].length;
    } else if ((m = /^\{\*[A-Za-z_$][A-Za-z0-9_$]*\}$/.exec(rest))) {
      // A trailing catch-all (the admin site resolves everything under "admin/").
      src += '([\\s\\S]*)';
      i += m[0].length;
    } else if (/^[{}()*?+!\\:]/.test(rest)) {
      throw new Error(`route syntax not supported by the URL table: ${route}`);
    } else {
      src += rest[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      i += 1;
    }
  }
  return new RegExp(`^${src}$`);
}

export class UrlConf {
  readonly patterns: UrlPattern[] = [];

  constructor(controllers: Type<unknown>[]) {
    for (const ctrl of controllers) {
      const ctrlPath: string | undefined = Reflect.getMetadata(PATH_METADATA, ctrl);
      for (const name of Object.getOwnPropertyNames(ctrl.prototype)) {
        if (name === 'constructor') continue;
        const fn = ctrl.prototype[name];
        if (typeof fn !== 'function') continue;
        const methodPath: string | undefined = Reflect.getMetadata(PATH_METADATA, fn);
        const method: RequestMethod | undefined = Reflect.getMetadata(METHOD_METADATA, fn);
        if (methodPath === undefined || method === undefined) continue;
        const route = nestRoute(ctrlPath, methodPath);
        let pattern = this.patterns.find((p) => p.route === route);
        if (!pattern) {
          pattern = { route, regex: routeRegex(route), methods: [] };
          this.patterns.push(pattern);
        }
        if (method === RequestMethod.ALL) pattern.methods = null;
        else if (pattern.methods) pattern.methods.push(RequestMethod[method]);
      }
    }
  }

  /** The route of a controller method, as registered with Express. */
  routeOf(ctrl: Type<unknown>, handler: Function): string {
    return nestRoute(Reflect.getMetadata(PATH_METADATA, ctrl), Reflect.getMetadata(PATH_METADATA, handler));
  }

  /** URLResolver.resolve: the first pattern matching path_info, or null (Resolver404). */
  resolve(pathInfo: string): UrlPattern | null {
    return this.patterns.find((p) => p.regex.test(pathInfo)) ?? null;
  }
}
