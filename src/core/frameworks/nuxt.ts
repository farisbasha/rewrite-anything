import fs from 'node:fs';
import path from 'node:path';

import { readText } from '../assess/detect.js';
import {
  AUTH_GUARD,
  allDeps,
  cleanVersion,
  emptyDiscovery,
  finish,
  scanAuth,
  scanCaching,
  scanClientApiCalls,
  scanDataLayer,
  scanEnv,
  scanHeavyDeps,
  scanUploads,
  uploadHits,
} from './common.js';
import { apiTags, pagesApiMethods } from './nextjs.js';
import type {
  AdapterDetection,
  ClientApiCall,
  Discovery,
  FrameworkAdapter,
  HttpMethod,
  Param,
  Rendering,
} from './types.js';
import {
  blankHtmlComments,
  bracketParams,
  byEvidence,
  CODE_EXTS,
  listFiles,
  listTree,
  loadSources,
  manifestLine,
  matchBracket,
  Src,
  unreadWarning,
} from './util.js';

/**
 * Nuxt 3 and 4: file-based pages under `pages/` (or `app/pages/`, or `<srcDir>/pages`) and Nitro server routes under
 * `server/api/**` (prefixed `/api`) and `server/routes/**`, with the verb from the file suffix (`users.get.ts`).
 * Reads `definePageMeta` (layout, path) and `routeRules` when they are literals; anything else is a warning, never a
 * guess. Never runs project code. Out of scope: modules, middleware, Nitro plugins.
 */

const ID = 'nuxt';
const LABEL = 'Nuxt';
const PAGE_EXTS = ['.vue', '.tsx', '.jsx'];
const SERVER_EXTS = ['.ts', '.js', '.mjs', '.mts', '.cjs'];
const VERBS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS', 'CONNECT', 'TRACE'];
const SUFFIX = new RegExp(`\\.(${VERBS.join('|')})$`, 'i');

/** Nuxt's default `ignore`: tests, specs, stories, type declarations, tool folders. */
const NUXT_IGNORE =
  /\.(?:test|spec|stories)\.[cm]?[jt]sx?$|\.d\.[cm]?ts$|(^|\/)\.(?:pnpm-store|vercel|netlify|output|git|cache|data)\//;

/**
 * Params of a Nuxt page: `[...slug]` becomes `/:slug(.*)*` in Vue Router, which also matches zero segments, so it is
 * an optional catch-all. (Nitro server routes keep `catch-all`.)
 */
export function pageParams(route: string): Param[] {
  return bracketParams(route).map((p) => (p.kind === 'catch-all' ? { ...p, kind: 'optional-catch-all' } : p));
}

/** Route with param names removed, so `/[id]` and `/[slug]` compare equal. */
const routeShape = (route: string): string =>
  route
    .replace(/\[\[\.\.\.[^\]]*\]\]|\[\.\.\.[^\]]*\]/g, '[...]')
    .replace(/\[\[[^\]]*\]\]/g, '[[]]')
    .replace(/\[[^\].]*\]/g, '[]')
    .replace(/:\w+(\([^)]*\))?([?*+])?/g, ':$2');

const isDir = (p: string): boolean => {
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
};

/** `users/[id].get` -> { segs: ['users', '[id]'], method: 'GET' }. Drops `index` and `(group)` folders. */
export function serverRouteOf(rest: string): { route: string; method?: string } {
  let name = rest.replace(/\.(ts|js|mjs|mts|cjs)$/, '');
  const m = SUFFIX.exec(name);
  const method = m ? m[1].toUpperCase() : undefined;
  if (m) name = name.slice(0, m.index);
  const segs = name.split('/').filter((s) => !/^\(.*\)$/.test(s));
  if (segs[segs.length - 1] === 'index') segs.pop();
  return { route: `/${segs.join('/')}`, method };
}

/** Page file below the pages folder -> route segments (index dropped, groups removed) and the mode suffix. */
export function pageRouteOf(rest: string): { segs: string[]; mode?: 'client' | 'server' } {
  let name = rest.replace(/\.(vue|tsx|jsx)$/, '');
  const m = /\.(client|server)$/.exec(name);
  if (m) name = name.slice(0, m.index);
  const segs = name.split('/').filter((s) => !/^\(.*\)$/.test(s));
  if (segs[segs.length - 1] === 'index') segs.pop();
  return { segs, mode: m ? (m[1] as 'client' | 'server') : undefined };
}

/** Params of a vue-router path (`/u/:id`, `/:lang?/x`, `/:slug(.*)*`), for a `definePageMeta({ path })`. */
export function vueRouterParams(p: string): Param[] {
  const out: Param[] = [];
  for (const m of p.matchAll(/:([A-Za-z_]\w*)(\([^)]*\))?([?*+])?/g))
    out.push({
      name: m[1],
      kind:
        m[3] === '*'
          ? 'optional-catch-all'
          : m[3] === '+'
            ? 'catch-all'
            : m[3] === '?'
              ? 'optional'
              : 'dynamic',
    });
  return out;
}

/** [start, end) offsets of `<script>` blocks in a .vue file; the whole file for .tsx/.jsx. */
function scriptRanges(s: Src): [number, number][] {
  if (!s.rel.endsWith('.vue')) return [[0, s.text.length]];
  const out: [number, number][] = [];
  for (const m of s.text.matchAll(/<script\b[^>]*>/g)) {
    const from = (m.index ?? 0) + m[0].length;
    const end = s.text.indexOf('</script>', from);
    out.push([from, end < 0 ? s.text.length : end]);
  }
  return out;
}

const inScript = (ranges: [number, number][], i: number) => ranges.some(([a, b]) => i >= a && i < b);

type Literal = { kind: 'string'; value: string } | { kind: 'false' } | { kind: 'other' } | undefined;

/** Value of a top-level `key:` inside an object literal body, read only when it is a plain literal. */
function literalKey(text: string, from: number, to: number, key: string): { lit: Literal; at: number } {
  const re = new RegExp(`(?:^|[,{\\s])${key}\\s*:\\s*`, 'g');
  re.lastIndex = from;
  let m: RegExpExecArray | null = re.exec(text);
  while (m && m.index < to) {
    // only top level of the object: no unbalanced brace between `from` and the key
    const before = text.slice(from + 1, m.index);
    if ((before.match(/[{[(]/g) ?? []).length === (before.match(/[}\])]/g) ?? []).length) {
      const v = text.slice(m.index + m[0].length, to);
      const str = /^(['"])([^'"\n]*)\1\s*(?:[,}\n]|$)/.exec(v) ?? /^`([^`$]*)`\s*(?:[,}\n]|$)/.exec(v);
      if (str) return { lit: { kind: 'string', value: str[2] ?? str[1] }, at: m.index };
      if (/^false\b/.test(v)) return { lit: { kind: 'false' }, at: m.index };
      return { lit: { kind: 'other' }, at: m.index };
    }
    m = re.exec(text);
  }
  return { lit: undefined, at: -1 };
}

interface RouteRule {
  pattern: string;
  prerender?: boolean;
  ssr?: boolean;
  line: number;
}

interface NuxtConfig {
  file?: string;
  ssr?: boolean;
  srcDir?: string;
  rules: RouteRule[];
  warnings: string[];
  pagesOff?: boolean;
}

function readConfig(root: string): NuxtConfig {
  const out: NuxtConfig = { rules: [], warnings: [] };
  for (const f of ['nuxt.config.ts', 'nuxt.config.js', 'nuxt.config.mjs']) {
    const raw = readText(path.join(root, f));
    if (raw === undefined) continue;
    out.file = f;
    const s = new Src(f, raw);
    const t = s.text;
    if (/(?:^|[,{\s])pages\s*:\s*false\b/.test(t)) out.pagesOff = true;
    const src = /(?:^|[,{\s])srcDir\s*:\s*/.exec(t);
    if (src) {
      const v = /^(['"])([^'"]+)\1/.exec(t.slice(src.index + src[0].length));
      if (v) out.srcDir = v[2].replace(/^\.\//, '').replace(/\/$/, '');
      else
        out.warnings.push(
          `${f} sets srcDir to a value that is not a plain string; the default folders were read.`,
        );
    }
    if (/['"]pages:extend['"]|\bpages\s*:\s*\{\s*extend\b|['"]pages:resolved['"]/.test(t))
      out.warnings.push(
        `${f} changes the page list in a pages:extend hook; those routes are made at build time and are not listed.`,
      );
    const rr = /\brouteRules\s*:\s*\{/.exec(t);
    const rrOpen = rr ? rr.index + rr[0].length - 1 : -1;
    const rrEnd = rr ? matchBracket(t, rrOpen) : -1;
    // top-level `ssr: false` (not one inside routeRules)
    const outside = rr ? t.slice(0, rr.index) + t.slice(rrEnd < 0 ? t.length : rrEnd) : t;
    if (/(?:^|[,{\s])ssr\s*:\s*false\b/.test(outside)) out.ssr = false;
    if (rr) {
      const open = rrOpen;
      const body = rrEnd < 0 ? '' : t.slice(open, rrEnd);
      for (const m of body.matchAll(/(['"])(\/[^'"]*)\1\s*:\s*\{([^{}]*)\}/g)) {
        const rule: RouteRule = { pattern: m[2], line: s.lineAt(open + (m.index ?? 0)) };
        const pre = /\bprerender\s*:\s*(true|false)/.exec(m[3]);
        if (pre) rule.prerender = pre[1] === 'true';
        const ssr = /\bssr\s*:\s*(true|false)/.exec(m[3]);
        if (ssr) rule.ssr = ssr[1] === 'true';
        out.rules.push(rule);
      }
    }
    break;
  }
  return out;
}

/** The most specific route rule for a route (`/blog/**` matches `/blog` and everything below it). */
function ruleFor(rules: RouteRule[], route: string): RouteRule | undefined {
  let best: RouteRule | undefined;
  for (const r of rules) {
    const ok = r.pattern.endsWith('/**')
      ? route === r.pattern.slice(0, -3) || route.startsWith(r.pattern.slice(0, -2))
      : r.pattern === route;
    if (ok && (!best || r.pattern.length > best.pattern.length)) best = r;
  }
  return best;
}

const NUXT_AUTH =
  /\b(?:requireUserSession|getUserSession|getServerSession|getToken)\s*\(|\bgetHeader\s*\(\s*\w+\s*,\s*['"]authorization['"]/i;
const NUXT_UPLOAD = /\breadMultipartFormData\s*\(|\breadFormData\s*\(/;
const HANDLER =
  /\b(?:defineEventHandler|eventHandler|defineCachedEventHandler|cachedEventHandler|defineWebSocketHandler)\s*\(|\bexport\s+default\b/;

/** Verbs a suffix-less Nitro handler checks: `assertMethod(event, ...)`, `isMethod(event, ...)`, `event.method === ...`. */
export function nitroMethods(s: Src): HttpMethod[] {
  const out = new Map<string, number>();
  for (const m of s.text.matchAll(/\b(?:assertMethod|isMethod)\s*\(\s*\w+\s*,\s*(\[[^\]]*\]|['"]\w+['"])/g))
    for (const v of m[1].matchAll(/['"](\w+)['"]/g)) {
      const verb = v[1].toUpperCase();
      if (VERBS.includes(verb) && !out.has(verb)) out.set(verb, s.lineAt(m.index ?? 0));
    }
  for (const x of pagesApiMethods(s)) if (!out.has(x.method)) out.set(x.method, x.line);
  return [...out]
    .map(([method, line]) => ({ method, line }))
    .sort((a, b) => VERBS.indexOf(a.method) - VERBS.indexOf(b.method));
}

export const nuxt: FrameworkAdapter = {
  apiVersion: 1,
  id: ID,
  label: LABEL,
  detect(dir: string): AdapterDetection | undefined {
    const deps = allDeps(dir);
    const name = deps.nuxt ? 'nuxt' : deps.nuxt3 ? 'nuxt3' : undefined;
    if (!name) return undefined;
    const version = cleanVersion(deps[name]);
    if (name === 'nuxt' && version && /^[012](\.|$)/.test(version)) return undefined; // Nuxt 2 and older: the nuxt2 detector
    return { version, evidence: [{ file: 'package.json', line: manifestLine(dir, name) }] };
  },
  discover(root: string): Discovery {
    const det = nuxt.detect(root);
    const deps = allDeps(root);
    const cfg = readConfig(root);
    const srcDir =
      cfg.srcDir ??
      (isDir(path.join(root, 'app/pages')) || fs.existsSync(path.join(root, 'app/app.vue')) ? 'app' : '');
    const join = (...p: string[]) => p.filter(Boolean).join('/');
    const pagesDir = join(srcDir, 'pages');
    const serverDir = [join(srcDir, 'server'), 'server'].find((x) => isDir(path.join(root, x))) ?? 'server';
    const routers = [pagesDir, serverDir].filter((x) => isDir(path.join(root, x)));
    const d = emptyDiscovery(
      { id: ID, label: LABEL, apiVersion: 1 },
      { version: det?.version, routers, bundler: 'vite', evidence: det?.evidence ?? [] },
    );
    d.warnings.push(...cfg.warnings);
    if (cfg.pagesOff) d.warnings.push(`${cfg.file} sets pages: false: the app has no file-based pages.`);
    if (!routers.length) d.warnings.push(`No ${pagesDir}/ or ${serverDir}/ folder found.`);

    const unread: string[] = [];
    const exts = [...CODE_EXTS, '.mts', '.vue'];
    // pages/ and server/ are listed in full (`.well-known`, `build`, `e2e` are URLs there), minus what Nuxt itself
    // ignores by default: test, spec and story files, type declarations and a few tool folders
    const routeRels = [pagesDir, serverDir]
      .flatMap((dir) => listTree(root, dir, exts, undefined, unread))
      .filter((r) => !NUXT_IGNORE.test(r));
    const rels = [...new Set([...listFiles(root, exts, undefined, unread), ...routeRels])].sort();
    const srcs = loadSources(root, rels, unread).map((s) =>
      s.rel.endsWith('.vue') ? new Src(s.rel, blankHtmlComments(s.raw)) : s,
    );
    const unreadNote = unreadWarning(unread);
    if (unreadNote) d.warnings.push(unreadNote);
    const byRel = new Map(srcs.map((s) => [s.rel, s]));
    const ignored = (rest: string) => rest.split('/').some((x) => x.startsWith('-'));

    // ---- pages
    const layoutsDir = join(srcDir, 'layouts');
    const appVue = byRel.get(join(srcDir, 'app.vue'));
    const pageSrcs = cfg.pagesOff
      ? []
      : srcs.filter(
          (s) =>
            s.rel.startsWith(`${pagesDir}/`) &&
            PAGE_EXTS.some((e) => s.rel.endsWith(e)) &&
            !ignored(s.rel.slice(pagesDir.length + 1)),
        );
    const fileKey = (s: Src) =>
      s.rel.slice(pagesDir.length + 1).replace(/\.(client|server)?\.?(vue|tsx|jsx)$/, '');
    const keys = new Map(pageSrcs.map((s) => [fileKey(s), s]));
    for (const s of pageSrcs) {
      const rest = s.rel.slice(pagesDir.length + 1);
      const key = fileKey(s);
      // a parent file (`users.vue` next to `users/`) wraps its children; with a `users/index.vue` it is not a page itself
      if (keys.has(`${key}/index`)) continue;
      const { segs, mode } = pageRouteOf(rest);
      const dirParts = key.split('/').slice(0, -1);
      const parents = dirParts
        .map((_, i) => keys.get(dirParts.slice(0, i + 1).join('/'))?.rel)
        .filter((x): x is string => !!x);
      let route = `/${segs.join('/')}`;
      let params = pageParams(route);
      const tags: string[] = [];
      const ranges = scriptRanges(s);
      let layoutName: string | false | undefined = 'default'; // undefined: not readable
      const meta = /\bdefinePageMeta\s*\(\s*\{/.exec(s.text);
      if (meta && inScript(ranges, meta.index)) {
        const open = meta.index + meta[0].length - 1;
        const end = matchBracket(s.text, open);
        const to = end < 0 ? s.text.length : end;
        const lay = literalKey(s.text, open, to, 'layout');
        if (lay.lit?.kind === 'string') layoutName = lay.lit.value;
        else if (lay.lit?.kind === 'false') layoutName = false;
        else if (lay.lit?.kind === 'other') {
          layoutName = undefined;
          d.warnings.push(
            `${s.rel}:${s.lineAt(lay.at)} definePageMeta layout is not a literal; its layout is not listed.`,
          );
        }
        const p = literalKey(s.text, open, to, 'path');
        if (p.lit?.kind === 'string') {
          route = p.lit.value;
          params = vueRouterParams(route);
          tags.push('custom-path');
        } else if (p.lit)
          d.warnings.push(
            `${s.rel}:${s.lineAt(p.at)} definePageMeta path is not a literal; the file route ${route} is listed instead.`,
          );
        if (literalKey(s.text, open, to, 'middleware').lit) tags.push('middleware');
      }
      const layouts: string[] = [];
      if (appVue) layouts.push(appVue.rel);
      if (typeof layoutName === 'string') {
        const lf = PAGE_EXTS.map((e) => byRel.get(`${layoutsDir}/${layoutName}${e}`)).find((x) => x);
        if (lf) layouts.push(lf.rel);
      } else if (layoutName === false) tags.push('no-layout');
      else tags.push('layout-unknown');
      layouts.push(...parents);
      const rule = ruleFor(cfg.rules, route);
      const rendering: Rendering =
        mode === 'client' || rule?.ssr === false || (cfg.ssr === false && rule?.ssr !== true)
          ? 'client'
          : rule?.prerender
            ? 'ssg'
            : 'ssr';
      if (mode === 'server') tags.push('server-component');
      if (mode === 'client') tags.push('client-only');
      if (rule) tags.push('route-rule');
      const dataFns = ['useFetch', 'useAsyncData', 'useLazyFetch', 'useLazyAsyncData', '$fetch']
        .filter((f) =>
          [...s.text.matchAll(new RegExp(`${f.replace('$', '\\$')}\\s*[(<]`, 'g'))].some((m) =>
            inScript(ranges, m.index ?? 0),
          ),
        )
        .sort();
      const first = route.split('/')[1] ?? '';
      d.pages.push({
        route,
        file: s.rel,
        line: 1,
        router: 'nuxt',
        params,
        rendering,
        runtime: 'unknown',
        layouts,
        locale: /^\[{1,2}(?:lang|locale)\]{1,2}$|^:(?:lang|locale)\??$/.test(first) || undefined,
        dataFns: dataFns.length ? dataFns : undefined,
        tags: tags.sort(),
      });
    }
    const errVue = byRel.get(join(srcDir, 'error.vue'));
    if (errVue)
      d.pages.push({
        route: '/',
        file: errVue.rel,
        line: 1,
        router: 'nuxt',
        params: [],
        rendering: 'ssr',
        runtime: 'unknown',
        layouts: [],
        special: 'error',
        tags: [],
      });

    // ---- server routes
    for (const [sub, prefix] of [
      ['api', '/api'],
      ['routes', ''],
    ] as const) {
      const base = `${serverDir}/${sub}/`;
      for (const s of srcs) {
        if (!s.rel.startsWith(base) || !SERVER_EXTS.some((e) => s.rel.endsWith(e)) || s.rel.endsWith('.d.ts'))
          continue;
        const rest = s.rel.slice(base.length);
        if (ignored(rest)) continue;
        const r = serverRouteOf(rest);
        const route = `${prefix}${r.route === '/' && prefix ? '' : r.route}` || '/';
        const h = HANDLER.exec(s.text);
        const hLine = s.lineAt(h?.index ?? 0);
        const found = r.method ? [{ method: r.method, line: hLine }] : nitroMethods(s);
        const methods = found.length ? found : [{ method: 'ANY', line: hLine }];
        const tags = apiTags(s);
        if (/\bdefineCachedEventHandler\s*\(|\bcachedEventHandler\s*\(/.test(s.text)) tags.push('cached');
        if (/\bdefineWebSocketHandler\s*\(/.test(s.text)) tags.push('websocket');
        d.apiRoutes.push({
          route,
          file: s.rel,
          line: methods[0].line,
          router: 'nuxt',
          params: bracketParams(route),
          methods,
          methodsDetected: found.length > 0,
          runtime: 'node',
          authHint: AUTH_GUARD.test(s.text) || NUXT_AUTH.test(s.text),
          upload: uploadHits(s).length > 0 || NUXT_UPLOAD.test(s.text),
          tags: [...new Set(tags)].sort(),
        });
      }
    }
    const byShape = new Map<string, string[]>();
    for (const p of d.pages.filter((x) => !x.special))
      byShape.set(routeShape(p.route), [...(byShape.get(routeShape(p.route)) ?? []), p.file]);
    for (const files of byShape.values())
      if (files.length > 1)
        d.warnings.push(
          `${files.length} page files give the same route shape: ${files.join(', ')}. Vue Router uses the first match.`,
        );
    const seen = new Map<string, string>();
    for (const r of d.apiRoutes)
      for (const m of r.methods) {
        const k = `${m.method} ${r.route}`;
        const prev = seen.get(k);
        if (prev) d.warnings.push(`${k} is defined twice (${prev} and ${r.file}); Nitro serves one of them.`);
        else seen.set(k, r.file);
      }

    // ---- components and cross-cutting
    const codeSrcs = srcs.filter((s) => CODE_EXTS.some((e) => s.rel.endsWith(e)) || s.rel.endsWith('.mts'));
    d.components.total = srcs.filter(
      (s) =>
        s.rel.endsWith('.vue') &&
        !s.rel.startsWith(`${pagesDir}/`) &&
        !s.rel.startsWith(`${layoutsDir}/`) &&
        s !== appVue &&
        s !== errVue,
    ).length;
    const allCode = [...codeSrcs, ...srcs.filter((s) => s.rel.endsWith('.vue'))];
    const front = allCode.filter((s) => !s.rel.startsWith(`${serverDir}/`));
    d.dataLayer = scanDataLayer(root, allCode, deps);
    d.auth = scanAuth(root, allCode, deps);
    d.caching = scanCaching(allCode);
    d.uploads = scanUploads(allCode);
    d.heavyDeps = scanHeavyDeps(root, deps);
    d.clientApiCalls = [...scanClientApiCalls(front), ...nuxtFetchCalls(front)]
      .sort((a, b) => byEvidence(a, b) || a.path.localeCompare(b.path))
      .filter((c, i, l) => i === 0 || byEvidence(c, l[i - 1]) !== 0 || c.path !== l[i - 1].path)
      .slice(0, 200);
    d.env = scanEnv(root, allCode).map((e) => (/^NUXT_PUBLIC_/.test(e.name) ? { ...e, public: true } : e));
    if (deps['@nuxtjs/i18n'])
      d.i18n = {
        kind: '@nuxtjs/i18n',
        evidence: [{ file: 'package.json', line: manifestLine(root, '@nuxtjs/i18n') }],
      };
    else {
      const loc = d.pages.find((p) => p.locale);
      if (loc) d.i18n = { kind: 'locale segment', evidence: [{ file: loc.file, line: 1 }] };
    }
    return finish(d);
  },
};

/** `useFetch('/api/x')`, `useLazyFetch(...)` with a literal path (`$fetch` is covered by the shared scanner). */
function nuxtFetchCalls(srcs: Src[]): ClientApiCall[] {
  const out: ClientApiCall[] = [];
  for (const s of srcs)
    for (const m of s.text.matchAll(/\buse(?:Lazy)?Fetch\s*(?:<[^>(]*>)?\(\s*(['"`])([^'"`\n$]+)\1/g)) {
      if (!m[2].startsWith('/')) continue;
      const method = /^[^)]*\bmethod\s*:\s*['"](\w+)['"]/.exec(
        s.text.slice((m.index ?? 0) + m[0].length),
      )?.[1];
      out.push({ ...s.ev(m.index ?? 0), path: m[2], method: method?.toUpperCase() });
    }
  return out;
}
