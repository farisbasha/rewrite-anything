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
import { apiTags } from './nextjs.js';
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
  splitTop,
  unreadWarning,
} from './util.js';

/**
 * Nuxt 3 and 4: file-based pages under `pages/` (or `app/pages/`, or `<srcDir>/pages`) and Nitro server routes under
 * `server/api/**` (prefixed `/api`) and `server/routes/**`, with the verb from the file suffix (`users.get.ts`).
 * Reads `definePageMeta` (layout, path, alias, redirect) and `routeRules` when they are literals; anything else is a
 * warning, never a guess. Never runs project code. Out of scope: modules, layers, Nitro plugins.
 */

const ID = 'nuxt';
const LABEL = 'Nuxt';
const PAGE_EXTS = ['.vue', '.tsx', '.jsx'];
const SERVER_EXTS = ['.ts', '.js', '.mjs', '.mts', '.cjs'];
const VERBS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS', 'CONNECT', 'TRACE'];
/** Nitro's file suffixes (lowercase only): `.get`, then `.dev` / `.prod` / `.prerender` for one environment. */
const SUFFIX = /(\.(connect|delete|get|head|options|patch|post|put|trace))?(\.(dev|prod|prerender))?$/;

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

/** Nuxt's `ignorePrefix` rule `**\/-*.*`: a file or folder whose name starts with `-` and has a dot in it. */
export const nuxtIgnored = (rest: string): boolean => rest.split('/').some((x) => /^-.*\./.test(x));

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

/**
 * `users/[id].get.ts` -> { route: '/users/[id]', method: 'GET' }; `x.get.dev.ts` also gives `env: 'dev'` (the route
 * exists only in that environment). Drops `index` and `(group)` folders, as Nitro does.
 */
export function serverRouteOf(rest: string): { route: string; method?: string; env?: string } {
  let name = rest.replace(/\.[A-Za-z]+$/, '');
  const m = SUFFIX.exec(name);
  const method = m?.index ? m[2]?.toUpperCase() : undefined;
  const env = m?.index ? m[4] : undefined;
  if (m?.index) name = name.slice(0, m.index);
  const segs = name.split('/').filter((s) => !/^\(.*\)$/.test(s));
  if (segs[segs.length - 1] === 'index') segs.pop();
  return env ? { route: `/${segs.join('/')}`, method, env } : { route: `/${segs.join('/')}`, method };
}

/** A layout file below `layouts/` -> its name: kebab-case, folders joined (`desktop/Wide.vue` is `desktop-wide`). */
export function layoutNameOf(rest: string): string {
  const kebab = (x: string) =>
    x
      .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
      .replace(/[_\s.]+/g, '-')
      .toLowerCase();
  const parts = rest.replace(/\.(vue|tsx|jsx)$/, '').split('/');
  for (let i = 0; i < parts.length; i++) parts[i] = kebab(parts[i]);
  if (parts[parts.length - 1] === 'index') parts.pop();
  const file = parts.pop() ?? '';
  const dir = parts.join('-');
  // a file name that repeats its folder (`desktop/DesktopWide.vue`) is not doubled
  return !dir || file === dir || file.startsWith(`${dir}-`) ? file || dir : `${dir}-${file}`;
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

type Literal =
  { kind: 'string'; value: string } | { kind: 'true' } | { kind: 'false' } | { kind: 'other' } | undefined;

/**
 * Value of a top-level `key:` inside an object literal body, read only when it is a plain literal. `at` is the key,
 * `valueAt` the start of its value.
 */
function literalKey(
  text: string,
  from: number,
  to: number,
  key: string,
): { lit: Literal; at: number; valueAt: number } {
  const re = new RegExp(`(?:^|[,{\\s])${key}\\s*:\\s*`, 'g');
  re.lastIndex = from;
  let m: RegExpExecArray | null = re.exec(text);
  while (m && m.index < to) {
    // only top level of the object: no unbalanced brace between `from` and the key
    const before = text.slice(from + 1, m.index);
    if ((before.match(/[{[(]/g) ?? []).length === (before.match(/[}\])]/g) ?? []).length) {
      const valueAt = m.index + m[0].length;
      const v = text.slice(valueAt, to);
      const at = m.index + (m[0].length - m[0].trimStart().length);
      const str = /^(['"])([^'"\n]*)\1\s*(?:[,}\n]|$)/.exec(v) ?? /^`([^`$]*)`\s*(?:[,}\n]|$)/.exec(v);
      if (str) return { lit: { kind: 'string', value: str[2] ?? str[1] }, at, valueAt };
      if (/^(true|false)\s*(?:[,}\n]|$)/.test(v))
        return { lit: { kind: v.startsWith('true') ? 'true' : 'false' }, at, valueAt };
      return { lit: { kind: 'other' }, at, valueAt };
    }
    m = re.exec(text);
  }
  return { lit: undefined, at: -1, valueAt: -1 };
}

/** The strings of a literal `'a'` or `['a', 'b']` value at `valueAt`; undefined when it is anything else. */
function literalStrings(text: string, valueAt: number): string[] | undefined {
  const one = /^(['"])([^'"\n]*)\1/.exec(text.slice(valueAt));
  if (one) return [one[2]];
  if (text[valueAt] !== '[') return undefined;
  const end = matchBracket(text, valueAt);
  if (end < 0) return undefined;
  const out: string[] = [];
  for (const [a, b] of splitTop(text, valueAt + 1, end - 1)) {
    const str = /^(['"])([^'"\n]*)\1$/.exec(text.slice(a, b).trim());
    if (!str) return undefined;
    out.push(str[2]);
  }
  return out;
}

/** How a page renders, and whether a route rule applied to it. */
type Rendered = { rendering: Rendering; rule: boolean };

/** A rendering option: a literal, or `'unknown'` when the value is not one (a warning says where). */
type Opt = boolean | 'unknown';

interface RouteRule {
  pattern: string;
  prerender?: Opt;
  ssr?: Opt;
  line: number;
}

interface NuxtConfig {
  file?: string;
  ssr?: Opt;
  srcDir?: string;
  rules: RouteRule[];
  warnings: string[];
  pagesOff?: boolean;
}

function optOf(lit: Literal): Opt | undefined {
  if (lit === undefined) return undefined;
  if (lit.kind === 'true' || lit.kind === 'false') return lit.kind === 'true';
  return 'unknown';
}

function readConfig(root: string): NuxtConfig {
  const out: NuxtConfig = { rules: [], warnings: [] };
  for (const f of ['nuxt.config.ts', 'nuxt.config.js', 'nuxt.config.mjs']) {
    const raw = readText(path.join(root, f));
    if (raw === undefined) continue;
    out.file = f;
    const s = new Src(f, raw);
    const t = s.text;
    // top-level keys of the config object only (`vite: { ssr: {...} }` is not Nuxt's `ssr`)
    const cfg = /\bdefineNuxtConfig\s*\(\s*\{|\bexport\s+default\s*\{/.exec(t);
    const open = cfg ? cfg.index + cfg[0].length - 1 : 0;
    const end = cfg ? matchBracket(t, open) : -1;
    const top = (key: string) => literalKey(t, open, end < 0 ? t.length : end, key);
    const where = (at: number) => `${f}:${s.lineAt(at)}`;
    if (top('pages').lit?.kind === 'false') out.pagesOff = true;
    const src = top('srcDir');
    if (src.lit?.kind === 'string') out.srcDir = src.lit.value.replace(/^\.\//, '').replace(/\/$/, '');
    else if (src.lit)
      out.warnings.push(
        `${where(src.at)} sets srcDir to a value that is not a plain string; the default folders were read.`,
      );
    const ssr = top('ssr');
    out.ssr = optOf(ssr.lit);
    if (out.ssr === 'unknown')
      out.warnings.push(`${where(ssr.at)} ssr is not a literal; pages are listed with rendering unknown.`);
    const ext = top('extends');
    if (ext.lit)
      out.warnings.push(
        `${where(ext.at)} extends other layers; their pages, layouts and server routes are not read.`,
      );
    if (/['"]pages:extend['"]|\bpages\s*:\s*\{\s*extend\b|['"]pages:resolved['"]/.test(t))
      out.warnings.push(
        `${f} changes the page list in a pages:extend hook; those routes are made at build time and are not listed.`,
      );
    const rr = /\brouteRules\s*:\s*\{/.exec(t);
    const rrOpen = rr ? rr.index + rr[0].length - 1 : -1;
    const rrEnd = rr ? matchBracket(t, rrOpen) : -1;
    if (rr && rrEnd > 0) out.rules = readRouteRules(s, rrOpen, rrEnd, out.warnings);
    break;
  }
  return out;
}

/** `routeRules: { '/x/**': { prerender: true, headers: {...} } }`: patterns and their literal ssr / prerender. */
function readRouteRules(s: Src, open: number, end: number, warnings: string[]): RouteRule[] {
  const t = s.text;
  const rules: RouteRule[] = [];
  for (const [a, b] of splitTop(t, open + 1, end - 1)) {
    const at = a + (t.slice(a, b).length - t.slice(a, b).trimStart().length);
    const km = /^(['"])([^'"\n]*)\1\s*:\s*\{/.exec(t.slice(at, b));
    if (!km) {
      warnings.push(
        `${s.rel}:${s.lineAt(at)} a routeRules entry is not a quoted pattern with an object; its rules are not read.`,
      );
      continue;
    }
    const ruleOpen = at + km[0].length - 1;
    const ruleEnd = matchBracket(t, ruleOpen);
    if (!ruleShapeRead(km[2])) {
      warnings.push(
        `${s.rel}:${s.lineAt(at)} routeRules '${km[2]}' has a pattern shape this reader does not match; its rules are not applied to any page.`,
      );
      continue;
    }
    const rule: RouteRule = { pattern: km[2], line: s.lineAt(at) };
    for (const key of ['prerender', 'ssr'] as const) {
      const v = literalKey(t, ruleOpen, ruleEnd < 0 ? b : ruleEnd, key);
      rule[key] = optOf(v.lit);
      if (rule[key] === 'unknown')
        warnings.push(
          `${s.rel}:${s.lineAt(v.at)} routeRules '${km[2]}' ${key} is not a literal; matching pages are listed with rendering unknown.`,
        );
    }
    rules.push(rule);
  }
  return rules;
}

/**
 * Whether ruleMatches models a pattern: literal, `*` and `:x` segments, optionally ending in `/**`. Others
 * (`/:lang/**`, `**` in the middle, `foo*` inside a segment) are matched by radix3 in ways not modeled here.
 */
function ruleShapeRead(pattern: string): boolean {
  const wild = pattern.endsWith('/**');
  const segs = (wild ? pattern.slice(0, -3) : pattern).split('/').slice(1);
  const plain = (x: string) => !/[*:]/.test(x);
  if (wild) return segs.every(plain);
  return segs.every((x) => x === '*' || /^:\w+$/.test(x) || plain(x));
}

/** Whether a route rule pattern applies to a route: exact, `*` / `:x` for one segment, `/x/**` for x and below it. */
function ruleMatches(pattern: string, route: string): boolean {
  if (pattern.endsWith('/**')) {
    const base = pattern.slice(0, -3);
    return route === base || route.startsWith(`${base}/`);
  }
  const ps = pattern.split('/');
  const rs = route.split('/');
  return ps.length === rs.length && ps.every((p, i) => p === '*' || p.startsWith(':') || p === rs[i]);
}

/**
 * The rules for a route, merged as Nitro does (`defu` over every matching rule, the most specific first): each key
 * comes from the most specific rule that sets it.
 */
function rulesFor(rules: RouteRule[], route: string): { prerender?: Opt; ssr?: Opt; matched: boolean } {
  // radix3's matchAll, reversed: the exact route, then `*` / `:x` patterns, then `/**` ones (longest first)
  const rank = (p: string) =>
    p.endsWith('/**') ? p.length : p.includes('*') || p.includes(':') ? 1e5 + p.length : 1e6 + p.length;
  const hits = rules.filter((r) => ruleMatches(r.pattern, route));
  hits.sort((a, b) => rank(b.pattern) - rank(a.pattern));
  return {
    prerender: hits.find((r) => r.prerender !== undefined)?.prerender,
    ssr: hits.find((r) => r.ssr !== undefined)?.ssr,
    matched: hits.length > 0,
  };
}

const NUXT_AUTH =
  /\b(?:requireUserSession|getUserSession|getServerSession|getToken)\s*\(|\bgetHeader\s*\(\s*\w+\s*,\s*['"]authorization['"]/i;
const NUXT_UPLOAD = /\breadMultipartFormData\s*\(|\breadFormData\s*\(/;
const HANDLER =
  /\b(?:defineEventHandler|eventHandler|defineCachedEventHandler|cachedEventHandler|defineWebSocketHandler)\s*\(|\bexport\s+default\b/;

/**
 * Verbs a suffix-less Nitro handler allows: only `assertMethod(event, ...)` restricts them. `isMethod(...)` and
 * `event.method` checks are branches inside a handler that still answers every verb (see METHOD_BRANCH).
 */
export function nitroMethods(s: Src): HttpMethod[] {
  const out = new Map<string, number>();
  for (const m of s.text.matchAll(/\bassertMethod\s*\(\s*\w+\s*,\s*(\[[^\]]*\]|['"]\w+['"])/g))
    for (const v of m[1].matchAll(/['"](\w+)['"]/g)) {
      const verb = v[1].toUpperCase();
      if (VERBS.includes(verb) && !out.has(verb)) out.set(verb, s.lineAt(m.index ?? 0));
    }
  return [...out]
    .map(([method, line]) => ({ method, line }))
    .sort((a, b) => VERBS.indexOf(a.method) - VERBS.indexOf(b.method));
}

/** A handler that branches on the verb: it answers every verb, so it stays ANY with tag `method-branches`. */
const METHOD_BRANCH = /\bisMethod\s*\(|\bevent\.(?:node\.req\.)?method\b|\bgetMethod\s*\(/;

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
    const old = deps.nuxt && !det ? cleanVersion(deps.nuxt) : undefined;
    if (old) {
      // `--framework nuxt` on a Nuxt 2 app: its pages and serverMiddleware work differently, so nothing is guessed
      const d2 = emptyDiscovery(
        { id: ID, label: LABEL, apiVersion: 1 },
        { version: old, routers: [], evidence: [{ file: 'package.json', line: manifestLine(root, 'nuxt') }] },
      );
      d2.warnings.push(
        `package.json:${manifestLine(root, 'nuxt')} has nuxt ${old}, which is Nuxt 2: this reader reads Nuxt 3 and 4 only, so no routes are listed.`,
      );
      return finish(d2);
    }
    const cfg = readConfig(root);
    const srcDir =
      cfg.srcDir ??
      (isDir(path.join(root, 'app/pages')) || fs.existsSync(path.join(root, 'app/app.vue')) ? 'app' : '');
    const join = (...p: string[]) => p.filter(Boolean).join('/');
    const pagesDir = join(srcDir, 'pages');
    // Nuxt 4 resolves serverDir from the root (`<rootDir>/server`), Nuxt 3 from srcDir
    const major = Number(/^\d+/.exec(det?.version ?? '')?.[0] ?? 0);
    const nuxt4 = major >= 4 || (!cfg.srcDir && srcDir === 'app');
    const serverDirs = nuxt4 ? ['server', join(srcDir, 'server')] : [join(srcDir, 'server'), 'server'];
    const found = [...new Set(serverDirs)].filter((x) => isDir(path.join(root, x)));
    const serverDir = found[0] ?? 'server';
    const routers = [pagesDir, serverDir].filter((x) => isDir(path.join(root, x)));
    const d = emptyDiscovery(
      { id: ID, label: LABEL, apiVersion: 1 },
      { version: det?.version, routers, bundler: 'vite', evidence: det?.evidence ?? [] },
    );
    d.warnings.push(...cfg.warnings);
    if (cfg.pagesOff) d.warnings.push(`${cfg.file} sets pages: false: the app has no file-based pages.`);
    if (!routers.length) d.warnings.push(`No ${pagesDir}/ or ${serverDir}/ folder found.`);
    if (found.length > 1)
      d.warnings.push(
        `${found[1]}/ is not read: Nuxt ${nuxt4 ? 4 : 3} uses ${serverDir}/ for server routes.`,
      );
    if (isDir(path.join(root, 'layers')))
      d.warnings.push('layers/ holds Nuxt layers; their pages, layouts and server routes are not read.');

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
    const ignored = nuxtIgnored;
    const renderingOf = (route: string, mode?: 'client' | 'server'): Rendered => {
      const r = rulesFor(cfg.rules, route);
      const ssr = r.ssr ?? cfg.ssr;
      const rendering: Rendering =
        mode === 'client' || ssr === false
          ? 'client'
          : ssr === 'unknown' || r.prerender === 'unknown'
            ? 'unknown'
            : r.prerender
              ? 'ssg'
              : 'ssr';
      return { rendering, rule: r.matched };
    };

    // ---- pages
    const layoutsDir = join(srcDir, 'layouts');
    const layoutFiles = new Map<string, string>();
    for (const s of srcs)
      if (s.rel.startsWith(`${layoutsDir}/`) && PAGE_EXTS.some((e) => s.rel.endsWith(e)))
        layoutFiles.set(layoutNameOf(s.rel.slice(layoutsDir.length + 1)), s.rel);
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
      let layoutAt = -1;
      let aliases: string[] = [];
      const meta = /\bdefinePageMeta\s*\(\s*\{/.exec(s.text);
      if (meta && inScript(ranges, meta.index)) {
        const open = meta.index + meta[0].length - 1;
        const end = matchBracket(s.text, open);
        const to = end < 0 ? s.text.length : end;
        const lay = literalKey(s.text, open, to, 'layout');
        layoutAt = lay.at;
        if (lay.lit?.kind === 'string') layoutName = lay.lit.value;
        else if (lay.lit?.kind === 'false') layoutName = false;
        else if (lay.lit) {
          layoutName = undefined;
          d.warnings.push(
            `${s.rel}:${s.lineAt(lay.at)} definePageMeta layout is not a literal; its layout is not listed.`,
          );
        }
        const al = literalKey(s.text, open, to, 'alias');
        if (al.lit) {
          const list = literalStrings(s.text, al.valueAt);
          if (list) aliases = list;
          else
            d.warnings.push(
              `${s.rel}:${s.lineAt(al.at)} definePageMeta alias is not a literal; the other paths of this page are not listed.`,
            );
        }
        const red = literalKey(s.text, open, to, 'redirect');
        if (red.lit) {
          tags.push('redirect');
          if (red.lit.kind !== 'string')
            d.warnings.push(
              `${s.rel}:${s.lineAt(red.at)} definePageMeta redirect is not a literal path; where it goes is not listed.`,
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
        const lf = layoutFiles.get(layoutNameOf(layoutName));
        if (lf) layouts.push(lf);
        else if (layoutName !== 'default') {
          tags.push('layout-unknown');
          d.warnings.push(
            `${s.rel}:${s.lineAt(layoutAt)} definePageMeta layout '${layoutName}' has no file in ${layoutsDir}/; its layout is not listed.`,
          );
        }
      } else if (layoutName === false) tags.push('no-layout');
      else tags.push('layout-unknown');
      layouts.push(...parents);
      const { rendering, rule } = renderingOf(route, mode);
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
      const isLocale = (r: string) =>
        /^\[{1,2}(?:lang|locale)\]{1,2}$|^:(?:lang|locale)\??$/.test(r.split('/')[1] ?? '') || undefined;
      d.pages.push({
        route,
        file: s.rel,
        line: 1,
        router: 'nuxt',
        params,
        rendering,
        runtime: 'unknown',
        layouts,
        locale: isLocale(route),
        dataFns: dataFns.length ? dataFns : undefined,
        tags: tags.sort(),
      });
      // definePageMeta({ alias }): the same page at other paths
      for (const a of aliases) {
        const r = renderingOf(a, mode);
        const aliasTags = tags.filter((t) => t !== 'route-rule' && t !== 'custom-path');
        if (r.rule) aliasTags.push('route-rule');
        d.pages.push({
          route: a,
          file: s.rel,
          line: 1,
          router: 'nuxt',
          params: vueRouterParams(a),
          rendering: r.rendering,
          runtime: 'unknown',
          layouts,
          locale: isLocale(a),
          dataFns: dataFns.length ? dataFns : undefined,
          tags: [...aliasTags, 'alias'].sort(),
        });
      }
    }
    // no file-based pages: app.vue renders every URL
    if (appVue && (cfg.pagesOff || !isDir(path.join(root, pagesDir)))) {
      d.warnings.push(`${appVue.rel} renders every URL without file-based pages; it is listed as /.`);
      d.pages.push({
        route: '/',
        file: appVue.rel,
        line: 1,
        router: 'nuxt',
        params: [],
        rendering: renderingOf('/').rendering,
        runtime: 'unknown',
        layouts: [],
        tags: ['app-vue-only'],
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
        if (r.env) tags.push(`env-${r.env}`);
        if (!found.length && METHOD_BRANCH.test(s.text)) tags.push('method-branches');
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
        // `x.get.dev.ts` and `x.get.prod.ts` are one route in two environments, not a duplicate
        const env = r.tags.find((t) => t.startsWith('env-')) ?? '';
        const k = `${m.method} ${r.route}`;
        const prev = seen.get(`${k} ${env}`);
        if (prev) d.warnings.push(`${k} is defined twice (${prev} and ${r.file}); Nitro serves one of them.`);
        else seen.set(`${k} ${env}`, r.file);
      }

    // ---- server middleware: every request goes through it
    for (const s of srcs) {
      const base = `${serverDir}/middleware/`;
      if (!s.rel.startsWith(base) || !SERVER_EXTS.some((e) => s.rel.endsWith(e)) || s.rel.endsWith('.d.ts'))
        continue;
      if (ignored(s.rel.slice(base.length))) continue;
      const h = HANDLER.exec(s.text);
      d.middleware.push({ ...s.ev(h?.index ?? 0), matcher: [], runtime: 'unknown' });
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
