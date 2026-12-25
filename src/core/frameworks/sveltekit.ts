import fs from 'node:fs';
import path from 'node:path';

import { readText } from '../assess/detect.js';
import {
  AUTH_GUARD,
  allDeps,
  cleanVersion,
  emptyDiscovery,
  finish,
  mergeEnv,
  runtimeOf,
  scanAuth,
  scanCaching,
  scanClientApiCalls,
  scanDataLayer,
  scanEnv,
  scanHeavyDeps,
  scanUploads,
  uploadHits,
} from './common.js';
import { apiTags, appHandlerMethods } from './nextjs.js';
import type {
  AdapterDetection,
  Capability,
  Discovery,
  Evidence,
  FrameworkAdapter,
  Param,
  Rendering,
} from './types.js';
import {
  blankHtmlComments,
  bracketParams,
  CODE_EXTS,
  dedupeEvidence,
  isTestFile,
  listFiles,
  listTree,
  loadSources,
  manifestLine,
  matchBracket,
  Src,
  unreadWarning,
} from './util.js';

/**
 * SvelteKit: file-based routes under `src/routes` (or `kit.files.routes`). Reads `+page.svelte` (pages, with
 * `+layout.svelte` chains, `(group)` folders and `@` layout resets), `+page.ts` / `+page.server.ts` (load, actions,
 * page options) and `+server.ts` (API endpoints, verbs from exported handlers). Never runs project code.
 */

const ID = 'sveltekit';
const LABEL = 'SvelteKit';
const EXTS = [...CODE_EXTS, '.svelte'];
const JS = '(?:ts|js|mjs)';

/** `+page@(app).svelte` -> { kind: 'page', reset: '(app)' }; anything that is not a route file -> undefined. */
export function routeFile(base: string):
  | {
      kind: 'page' | 'layout' | 'error' | 'server' | 'page-js' | 'layout-js';
      server?: boolean;
      reset?: string;
    }
  | undefined {
  let m = /^\+(page|layout)(?:@([^.]*))?\.svelte$/.exec(base);
  if (m)
    return m[2] === undefined
      ? { kind: m[1] as 'page' | 'layout' }
      : { kind: m[1] as 'page' | 'layout', reset: m[2] };
  if (base === '+error.svelte') return { kind: 'error' };
  m = new RegExp(`^\\+(page|layout)(\\.server)?\\.${JS}$`).exec(base);
  if (m) return { kind: m[1] === 'page' ? 'page-js' : 'layout-js', server: !!m[2] };
  if (new RegExp(`^\\+server\\.${JS}$`).test(base)) return { kind: 'server' };
  return undefined;
}

/** Characters that stay percent-encoded after an escape is decoded (they mean something in a route). */
const KEEP_ENCODED = new Set(['[', ']', '%', '#', '?', '/']);

/** `[x+3a]` (hex) and `[u+1f600]` / `[u+d83d-de00]` (code points) -> the character, as SvelteKit decodes them. */
export function decodeEscapes(seg: string): string {
  return seg.replace(/\[(x|u)\+([0-9a-fA-F]+(?:-[0-9a-fA-F]+)*)\]/g, (m, kind: string, hex: string) => {
    if (kind === 'x' && hex.includes('-')) return m;
    let ch: string;
    try {
      const codes = hex.split('-').map((h) => Number.parseInt(h, 16));
      ch = kind === 'x' ? String.fromCharCode(codes[0]) : String.fromCharCode(...codes);
      if (kind === 'u' && codes.length === 1 && codes[0] > 0xffff) ch = String.fromCodePoint(codes[0]);
    } catch {
      return m;
    }
    return [...ch].map((c) => (KEEP_ENCODED.has(c) ? encodeURIComponent(c) : c)).join('');
  });
}

/**
 * Route of a folder below the routes root: `(group)` folders removed, `[x+nn]` / `[u+nnnn]` escapes decoded,
 * everything else kept as written.
 */
export function routeOfDir(dir: string): string {
  const segs = dir ? dir.split('/').filter((s) => !/^\(.*\)$/.test(s)) : [];
  return `/${segs.map(decodeEscapes).join('/')}`;
}

/** Params of a SvelteKit route: `[...rest]` also matches zero segments, so it is an optional catch-all. */
export function svelteParams(route: string): Param[] {
  return bracketParams(route).map((p) => (p.kind === 'catch-all' ? { ...p, kind: 'optional-catch-all' } : p));
}

/**
 * The keys SvelteKit compares to refuse two routes with the same URLs (`prevent_conflicts` in its manifest code):
 * groups removed, `[x]` is `<*>`, `[x=m]` is `<=m>` (a matcher keeps routes apart), and a `[[x]]` that is not last gives
 * one key with and one without the segment.
 */
export function conflictKeys(id: string): string[] {
  const normalized = id
    .replace(/(?<=^|\/)\(.+?\)(?=$|\/)/g, '')
    .replace(/\[[ux]\+([0-9a-f]+)\]/g, (m, x: string) => {
      const code = Number.parseInt(x, 16);
      return code > 0x10ffff ? m : String.fromCodePoint(code).replace(/\//g, '%2f');
    })
    .replace(
      /\[(?:(\[)|(\.\.\.))?.+?(=.+?)?\]\]?/g,
      (_, optional?: string, rest?: string, matcher?: string) =>
        `<${optional ? '?' : ''}${rest ?? ''}${matcher ?? '*'}>`,
    );
  let permutations = [normalized];
  if (!/<\?.+?>$/.test(normalized) && /<\?.+?>/.test(normalized)) {
    const split = normalized.split(/<\?(.+?)>/g);
    permutations = [split[0]];
    for (let i = 1; i < split.length; i += 2) {
      const matcher = split[i];
      const next = split[i + 1];
      permutations = permutations.flatMap((b) =>
        matcher === '*' && b.endsWith('//') ? [b + next] : [b + next, `${b}<${matcher}>${next}`],
      );
    }
  }
  return permutations.map((p) =>
    p
      .replace(/\/{2,}/, '/')
      .replace(/^\//, '')
      .replace(/\/$/, ''),
  );
}

/**
 * svelte.config: the routes folder (literal `kit.files.routes`, else `src/routes`) and warnings for what changes the
 * route files in ways this reader does not follow.
 */
function readSvelteConfig(root: string, deps: Record<string, string>): { dir: string; warnings: string[] } {
  const warnings: string[] = [];
  let dir = 'src/routes';
  for (const f of ['svelte.config.js', 'svelte.config.mjs', 'svelte.config.ts']) {
    const t = readText(path.join(root, f));
    if (!t) continue;
    const src = new Src(f, t);
    const s = src.text;
    const files = /\bfiles\s*:\s*\{/.exec(s);
    if (files) {
      const open = files.index + files[0].length - 1;
      const end = matchBracket(s, open);
      const body = s.slice(open, end < 0 ? s.length : end);
      const key = /(?:^|[,{\s])routes\s*:\s*/.exec(body);
      const lit = key && /^(['"`])([^'"`$\n]+)\1/.exec(body.slice(key.index + key[0].length));
      if (lit) dir = lit[2].replace(/^\.\//, '').replace(/\/$/, '');
      else if (key)
        warnings.push(
          `${f}:${src.lineAt(open + key.index + 1)} sets kit.files.routes to a value that is not a plain string; read src/routes instead.`,
        );
    }
    const ext = /(?:^|[,{\s])extensions\s*:\s*/.exec(s);
    if (ext) {
      const v = s.slice(ext.index + ext[0].length);
      const arr = v.startsWith('[') ? v.slice(0, Math.max(matchBracket(v, 0), 0)) : '';
      const names = [...arr.matchAll(/(['"])([^'"]*)\1/g)].map((m) => m[2]);
      if (!arr || /[^\s,'"[\]\w.-]/.test(arr) || names.some((n) => n !== '.svelte'))
        warnings.push(
          `${f}:${src.lineAt(ext.index + 1)} sets extensions: page and layout files with other extensions (mdsvex +page.svx, +page.md) are not read.`,
        );
    }
    break;
  }
  if (deps.mdsvex && !warnings.some((w) => w.includes('sets extensions')))
    warnings.push(
      `package.json:${manifestLine(root, 'mdsvex')} has mdsvex: +page.svx / +page.md pages are not read.`,
    );
  return { dir, warnings };
}

/** A page option; `value` is undefined when it is not a literal (`prerender = !dev`): not read, never guessed. */
interface PageOptions {
  prerender?: { value?: boolean; ev: Evidence };
  ssr?: { value?: boolean; ev: Evidence };
  csr?: { value?: boolean; ev: Evidence };
}

/** `export const prerender = true | 'auto' | false`, `ssr`, `csr` in a +page/+layout script. */
function pageOptions(s: Src): PageOptions {
  const out: PageOptions = {};
  for (const m of s.text.matchAll(/\bexport\s+const\s+(prerender|ssr|csr)\b\s*(?::[^=\n]+)?=\s*([^;\n]+)/g)) {
    const key = m[1] as keyof PageOptions;
    const v = m[2].trim();
    out[key] = {
      value: /^(?:true|'auto'|"auto")$/.test(v) ? true : v === 'false' ? false : undefined,
      ev: s.ev(m.index ?? 0),
    };
  }
  return out;
}

const hasExport = (s: Src, name: string): number | undefined => {
  const m = new RegExp(
    `\\bexport\\s+(?:async\\s+)?function\\s+${name}\\b|\\bexport\\s+(?:const|let|var)\\s+${name}\\b|\\bexport\\s*\\{[^}]*\\b(?:as\\s+)?${name}\\s*(?:,|\\})`,
  ).exec(s.text);
  return m ? m.index : undefined;
};

const SVELTE_AUTH = /\blocals\.(?:user|session|auth|getSession|safeGetSession)\b/;

export const sveltekit: FrameworkAdapter = {
  apiVersion: 1,
  id: ID,
  label: LABEL,
  detect(dir: string): AdapterDetection | undefined {
    const deps = allDeps(dir);
    if (!deps['@sveltejs/kit']) return undefined;
    return {
      version: cleanVersion(deps['@sveltejs/kit']),
      evidence: [{ file: 'package.json', line: manifestLine(dir, '@sveltejs/kit') }],
    };
  },
  discover(root: string): Discovery {
    const det = sveltekit.detect(root);
    const deps = allDeps(root);
    const rd = readSvelteConfig(root, deps);
    const d = emptyDiscovery(
      { id: ID, label: LABEL, apiVersion: 1 },
      { version: det?.version, routers: [rd.dir], bundler: 'vite', evidence: det?.evidence ?? [] },
    );
    d.warnings.push(...rd.warnings);
    let isDir = false;
    try {
      isDir = fs.statSync(path.join(root, rd.dir)).isDirectory();
    } catch {
      /* missing */
    }
    if (!isDir) d.warnings.push(`No ${rd.dir}/ folder found.`);

    const unread: string[] = [];
    // the routes folder is listed in full (`.well-known`, `build`, `ios`, `e2e` are URLs there); test files count
    // only when they are not `+` route files
    const routeRels = listTree(root, rd.dir, EXTS, undefined, unread).filter(
      (r) => path.posix.basename(r).startsWith('+') || !isTestFile(r),
    );
    const rels = [...new Set([...listFiles(root, EXTS, undefined, unread), ...routeRels])].sort();
    const srcs = loadSources(root, rels, unread).map((s) =>
      s.rel.endsWith('.svelte') ? new Src(s.rel, blankHtmlComments(s.raw)) : s,
    );
    const unreadNote = unreadWarning(unread);
    if (unreadNote) d.warnings.push(unreadNote);
    const codeSrcs = srcs.filter((s) => CODE_EXTS.some((e) => s.rel.endsWith(e)));

    // ---- route files, by folder
    type Entry = { s: Src; info: NonNullable<ReturnType<typeof routeFile>> };
    const byDir = new Map<string, Entry[]>();
    const prefix = `${rd.dir}/`;
    for (const s of srcs) {
      if (!s.rel.startsWith(prefix)) continue;
      const rest = s.rel.slice(prefix.length);
      const info = routeFile(path.posix.basename(rest));
      if (!info) continue;
      const dir = path.posix.dirname(rest) === '.' ? '' : path.posix.dirname(rest);
      byDir.set(dir, [...(byDir.get(dir) ?? []), { s, info }]);
    }
    const at = (dir: string, kind: Entry['info']['kind'], server?: boolean) =>
      (byDir.get(dir) ?? []).find(
        (e) => e.info.kind === kind && (server === undefined || !!e.info.server === server),
      );
    const ancestors = (dir: string): string[] => {
      const segs = dir ? dir.split('/') : [];
      return ['', ...segs.map((_, i) => segs.slice(0, i + 1).join('/'))];
    };
    const lastSeg = (dir: string) => dir.split('/').pop() ?? '';

    /**
     * Layout folders that wrap `dir` (outermost first) and the folders whose `+error.svelte` applies, honouring `@`
     * resets on the page and on layouts, as SvelteKit walks them.
     */
    const resetWarned = new Set<string>();
    const layoutDirs = (
      dir: string,
      reset: string | undefined,
      where: string,
    ): { layouts: string[]; errors: string[] } => {
      const anc = ancestors(dir);
      const find = (from: number, seg: string, by: string): number => {
        if (seg === '' || from < 1) return 0;
        for (let k = from; k >= 1; k--) if (lastSeg(anc[k]) === seg) return k;
        if (!resetWarned.has(by))
          d.warnings.push(
            `${by}: layout reset @${seg} names no parent folder, so SvelteKit fails the build; listed with the root layout.`,
          );
        resetWarned.add(by);
        return 0;
      };
      const layouts: string[] = [];
      const errors: string[] = [];
      let i = reset === undefined ? anc.length - 1 : find(anc.length - 1, reset, where);
      while (i >= 0) {
        if (at(anc[i], 'error')) errors.unshift(anc[i]);
        const lay = at(anc[i], 'layout');
        if (lay || at(anc[i], 'layout-js')) {
          layouts.unshift(anc[i]);
          // `+layout@x.svelte`: its parent is the layout of folder x (the root layout for `@`)
          if (lay && lay.info.reset !== undefined && i > 0) {
            i = find(i - 1, lay.info.reset, lay.s.rel);
            continue;
          }
        }
        i--;
      }
      return { layouts, errors };
    };
    const optionWarned = new Set<string>();

    const dirs = [...byDir.keys()].sort();
    const conflicts = new Map<string, string>();
    for (const dir of dirs) {
      const route = routeOfDir(dir);
      const params = svelteParams(route);
      const component = at(dir, 'page');
      const pageJs = at(dir, 'page-js', false);
      const pageServer = at(dir, 'page-js', true);
      // a +page.ts / +page.server.ts without +page.svelte is still a page (actions, a redirect in load)
      const page = component ?? pageServer ?? pageJs;
      const leafFile = (page ?? at(dir, 'server'))?.s.rel;
      if (leafFile)
        for (const key of conflictKeys(`/${dir}`)) {
          const prev = conflicts.get(key);
          if (prev)
            d.warnings.push(
              `${prev} and ${leafFile} give the same URLs (/${key}); SvelteKit fails the build on conflicting routes.`,
            );
          else conflicts.set(key, leafFile);
        }
      if (page) {
        const reset = component?.info.reset;
        const chain = layoutDirs(dir, reset, page.s.rel);
        const lays = chain.layouts;
        // page options: layouts that apply (outer to inner), then the page's own scripts
        const optSrcs: Src[] = [];
        for (const l of lays)
          for (const srv of [true, false]) {
            const e = at(l, 'layout-js', srv);
            if (e) optSrcs.push(e.s);
          }
        for (const e of [pageServer, pageJs]) if (e) optSrcs.push(e.s);
        const opts: PageOptions = {};
        for (const s of optSrcs) Object.assign(opts, pageOptions(s));
        for (const [k, o] of Object.entries(opts) as [string, { value?: boolean; ev: Evidence }][]) {
          const site = `${o.ev.file}:${o.ev.line}`;
          if (o.value !== undefined || optionWarned.has(site)) continue;
          optionWarned.add(site);
          d.warnings.push(
            `${site} ${k} is not a literal; pages it applies to are listed with ${k === 'csr' ? 'csr unknown' : 'rendering unknown'}.`,
          );
        }
        const optUnknown = [opts.ssr, opts.prerender].some((o) => o && o.value === undefined);
        const rendering: Rendering =
          opts.ssr?.value === false
            ? 'client'
            : optUnknown
              ? 'unknown'
              : opts.prerender?.value
                ? 'ssg'
                : 'ssr';
        const dataFns: string[] = [];
        if (pageJs && hasExport(pageJs.s, 'load') !== undefined) dataFns.push('load');
        if (pageServer && hasExport(pageServer.s, 'load') !== undefined) dataFns.push('server-load');
        if (pageServer && hasExport(pageServer.s, 'actions') !== undefined) dataFns.push('actions');
        const tags: string[] = [];
        if (opts.csr?.value === false) tags.push('no-csr');
        if (reset !== undefined) tags.push('layout-reset');
        if (!component) tags.push('no-component');
        if (params.some((p) => p.matcher)) tags.push('param-matcher');
        if (chain.errors.length) tags.push('error-boundary');
        const rt = [pageServer, pageJs].map((e) => e && runtimeOf(e.s)).find((x) => x);
        const first = route.split('/')[1] ?? '';
        d.pages.push({
          route,
          file: page.s.rel,
          line: 1,
          router: 'sveltekit',
          params,
          rendering,
          runtime: rt?.runtime ?? 'unknown',
          layouts: lays.map((l) => at(l, 'layout')?.s.rel).filter((x): x is string => !!x),
          locale: /^\[{1,2}(?:lang|locale)(?:=\w+)?\]{1,2}$/.test(first) || undefined,
          dataFns: dataFns.length ? dataFns.sort() : undefined,
          tags: tags.sort(),
        });
      }
      const err = at(dir, 'error');
      if (err && dir === '')
        d.pages.push({
          route,
          file: err.s.rel,
          line: 1,
          router: 'sveltekit',
          params: [],
          rendering: 'ssr',
          runtime: 'unknown',
          layouts: [],
          special: 'error',
          tags: [],
        });
      for (const e of [component, pageJs, pageServer, at(dir, 'server')]) {
        const rt = e && runtimeOf(e.s);
        if (e && rt) d.runtimeHints.push({ file: e.s.rel, line: rt.line, runtime: rt.runtime });
      }

      // ---- +server endpoints
      const ep = at(dir, 'server');
      if (ep) {
        const s = ep.s;
        const found = appHandlerMethods(s);
        const fallback = hasExport(s, 'fallback');
        const methods = found.length ? found : [{ method: 'ANY', line: s.lineAt(fallback ?? 0) }];
        const tags = apiTags(s).filter((t) => t !== 'next-auth');
        if (fallback !== undefined) tags.push('fallback');
        // other verbs than the ones listed reach `fallback`
        if (fallback !== undefined && found.length) tags.push('fallback-other-verbs');
        if (page) tags.push('content-negotiation');
        if (!found.length && fallback === undefined)
          d.warnings.push(`${s.rel} exports no request handler that could be read; listed as ANY.`);
        const rt = runtimeOf(s);
        d.apiRoutes.push({
          route,
          file: s.rel,
          line: methods[0].line,
          router: 'sveltekit',
          params,
          methods,
          methodsDetected: found.length > 0,
          runtime: rt?.runtime ?? 'node',
          authHint: AUTH_GUARD.test(s.text) || SVELTE_AUTH.test(s.text),
          upload: uploadHits(s).length > 0,
          tags: [...new Set(tags)].sort(),
        });
      }
    }

    // ---- hooks (server middleware: every request goes through `handle`)
    for (const f of ['src/hooks.server.ts', 'src/hooks.server.js', 'src/hooks.server.mjs']) {
      const s = srcs.find((x) => x.rel === f);
      const at2 = s && hasExport(s, 'handle');
      if (s && at2 !== undefined) d.middleware.push({ ...s.ev(at2), matcher: [], runtime: 'unknown' });
    }

    // ---- components: .svelte files that are not route files
    d.components.total = srcs.filter(
      (s) => s.rel.endsWith('.svelte') && !path.posix.basename(s.rel).startsWith('+'),
    ).length;

    // ---- cross-cutting
    // front-end code only: not endpoints, hooks, `.server` modules or `$lib/server`
    const scriptSrcs = srcs.filter((s) => !/\+server\.|\.server\.|(^|\/)src\/lib\/server\//.test(s.rel));
    d.dataLayer = scanDataLayer(root, codeSrcs, deps);
    d.auth = scanAuth(root, codeSrcs, deps);
    d.caching = scanCaching(codeSrcs).concat(svelteCaching(codeSrcs));
    d.uploads = scanUploads(codeSrcs);
    d.heavyDeps = scanHeavyDeps(root, deps);
    d.clientApiCalls = scanClientApiCalls(scriptSrcs);
    d.env = mergeEnv(scanEnv(root, srcs), svelteEnv(srcs));
    const intl = [
      '@inlang/paraglide-sveltekit',
      '@inlang/paraglide-js',
      'sveltekit-i18n',
      'svelte-i18n',
    ].find((x) => deps[x]);
    const loc = d.pages.find((p) => p.locale);
    if (intl) d.i18n = { kind: intl, evidence: [{ file: 'package.json', line: manifestLine(root, intl) }] };
    else if (loc) d.i18n = { kind: 'locale segment', evidence: [{ file: loc.file, line: 1 }] };
    return finish(d);
  },
};

/** `import { X } from '$env/static/private'` and `env.X` after an `$env/dynamic/*` import. */
function svelteEnv(srcs: Src[]): { name: string; public: boolean; ev: Evidence }[] {
  const out: { name: string; public: boolean; ev: Evidence }[] = [];
  for (const s of srcs) {
    for (const m of s.text.matchAll(
      /\bimport\s*\{([^}]*)\}\s*from\s*['"]\$env\/static\/(private|public)['"]/g,
    )) {
      const base = (m.index ?? 0) + m[0].indexOf(m[1]);
      for (const part of m[1].matchAll(/([A-Za-z_][A-Za-z0-9_]*)(?:\s+as\s+\w+)?/g))
        out.push({ name: part[1], public: m[2] === 'public', ev: s.ev(base + (part.index ?? 0)) });
    }
    for (const dyn of s.text.matchAll(
      /\bimport\s*\{\s*env(?:\s+as\s+([A-Za-z_$][\w$]*))?\s*\}\s*from\s*['"]\$env\/dynamic\/(private|public)['"]/g,
    )) {
      const local = (dyn[1] ?? 'env').replace(/\$/g, '\\$');
      // `env.X` on the imported binding, never `process.env.X` or `foo.env.X`
      for (const m of s.text.matchAll(new RegExp(`(?<![\\w$.])${local}\\.([A-Za-z_][A-Za-z0-9_]*)`, 'g')))
        out.push({ name: m[1], public: dyn[2] === 'public', ev: s.ev(m.index ?? 0) });
    }
  }
  return out;
}

/** Prerendered pages and `setHeaders({ 'cache-control' })`. */
function svelteCaching(srcs: Src[]): Capability[] {
  const out: Capability[] = [];
  const kinds: [string, RegExp][] = [
    ['prerender', /\bexport\s+const\s+prerender\s*(?::\s*[\w']+\s*)?=\s*(?:true|'auto'|"auto")/g],
    ['setHeaders-cache-control', /\bsetHeaders\s*\(\s*\{[^}]*cache-control/gi],
  ];
  for (const [kind, re] of kinds) {
    const ev: Evidence[] = [];
    for (const s of srcs) for (const m of s.text.matchAll(re)) ev.push(s.ev(m.index ?? 0));
    if (ev.length) {
      const list = dedupeEvidence(ev);
      out.push({ kind, evidence: list.slice(0, 12), count: list.length });
    }
  }
  return out;
}
