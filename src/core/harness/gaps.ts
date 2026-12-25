import fs from 'node:fs';
import path from 'node:path';

import { discoverRoutes, ROUTE_READERS } from '../frameworks/index.js';
import { Registry } from '../registry.js';
import { HARNESS_DIR, insideRoot, readJson } from './layout.js';
import type { Plan } from './plan.js';

/**
 * What the plan does not map yet, shown to the person who approves it (gate G7): every warning of the detector, of
 * the route readers and of the screen readers, files a reader could not read, routes or screens a reader found that
 * discovery.json does not list,
 * the open questions of discovery.json and what the plan puts out of scope. Derived from the files on disk, so the list
 * does not depend on the agent having written down its own gaps. Approving the plan accepts these.
 */
export interface PlanGap {
  kind: 'detect-note' | 'reader-warning' | 'not-in-discovery' | 'open-question' | 'out-of-scope';
  /** Stack folder the gap belongs to, when there is one. */
  stack?: string;
  /** The reader behind a `reader-warning` or `not-in-discovery` gap, when it is not `rwa routes`. */
  reader?: string;
  /** What is not mapped. */
  text: string;
  /**
   * Why it is not mapped, always set. For a detector note or a reader warning the tool's own sentence is the reason,
   * so it equals `text`; for the other kinds it is the second half of the line.
   */
  reason: string;
}

/** What a screen reader found in one app folder. */
export interface ScreenReading {
  /** Everything the reader warns about, files and folders it could not read included. */
  warnings: string[];
  /** Screens it found: `route` is a URL path (`/habit/[id]`, `/user/:id`) or, without one, the screen name. */
  screens: { route: string; name?: string }[];
}

/**
 * A screen reader for app stacks (React Native, Expo, Flutter). They live in src/modes, which core never imports, so
 * the app mode registers them here (src/modes/app/screen-readers.ts, loaded by the CLI and the MCP server) and
 * planGaps runs them again on every matching stack of discovery.json, like the route readers.
 */
export interface ScreenReader {
  /** Detector framework id (`rwa detect`, `frameworkId` in discovery.json) the reader reads. */
  id: string;
  /** The command that shows the same reading, used as the gap label (`rwa inventory`). */
  command: string;
  read(dir: string): ScreenReading;
}

export const SCREEN_READERS = new Registry<ScreenReader>('screen reader');

interface DiscoveryFile {
  stacks?: {
    dir?: string;
    frameworkId?: string;
    surface?: { routes?: { path?: string }[]; screens?: { name?: string; route?: string }[] };
  }[];
  unknowns?: { question?: string; blocks?: string; stack?: string }[];
}

function readIfThere(file: string): unknown {
  if (!fs.existsSync(file)) return undefined;
  try {
    return readJson(file);
  } catch {
    return undefined;
  }
}

/**
 * A parameter inside a segment (`user-[id]`, `user-:id`, `user-{id}`). A `:word` right after a letter or digit is
 * literal text (`items:batchGet`, a Google-style custom method), not a parameter.
 */
const MID_PARAM = /\[\[[^\]]*\]\]|\[[^\]]*\]|(?<![A-Za-z0-9]):[A-Za-z_]\w*(?:\([^)]*\))?|\{[^}]*\}/g;
const segShape = (seg: string): string =>
  /^(?::.+|\{.+\}|\[.+\]|\$.*|\*)$/.test(seg) ? '{}' : seg.replace(/\?$/, '').replace(MID_PARAM, '{}');

/**
 * A route as a comparable shape: no origin, no hash-router `/#`, no query, every parameter (`:id`, `{id}`, `[id]`,
 * `[...slug]`, `$id`, `*`) as `{}`, also inside a segment (`user-[id]`, `user-:id` and `user-{id}` give `user-{}`;
 * `items:batchGet` stays as written), no trailing slash.
 */
export function pathShape(route: string): string {
  let p = route
    .trim()
    .replace(/^[a-z][a-z0-9+.-]*:\/\/[^/]*/i, '')
    .replace(/[?].*$/, '');
  p = p.replace(/^\/?#/, '');
  if (!p.startsWith('/')) p = `/${p}`;
  p = p.split('/').map(segShape).join('/');
  if (p.length > 1) p = p.replace(/\/+$/, '');
  return p || '/';
}

/**
 * The shapes a found route can be listed as: an optional segment (`[[lang]]`, `[[...slug]]`, `:lang?`) may be there or
 * not, so `/[[lang]]/about` is listed by `/about` or by `/{lang}/about`.
 */
function listedAs(route: string): string[] {
  const segs = route.split('/');
  const optional = (seg: string) => /^\[\[.+\]\]$|^:\w+(?:\([^)]*\))?\?$/.test(seg);
  if (segs.length > 12 || !segs.some(optional)) return [pathShape(route)];
  let out = [''];
  for (const seg of segs.filter(Boolean))
    out = out.flatMap((p) => (optional(seg) ? [p, `${p}/${seg}`] : [`${p}/${seg}`]));
  return [...new Set(out.map((p) => pathShape(p || '/')))];
}

/**
 * Routes a reader found that discovery.json lists under no route or screen. An app under a basename (`/app/about` for
 * the reader's `/about`) counts as listed only when one base starts every listed route of the stack and explains more
 * found routes than no base does; the base itself is then the root page.
 */
export function unlisted(found: string[], listed: string[]): string[] {
  const forms = new Map<string, string[]>();
  for (const r of found) {
    const k = pathShape(r);
    forms.set(k, [...(forms.get(k) ?? []), ...listedAs(r)]);
  }
  const shapes = [...forms.keys()];
  const hit = (shape: string, set: Set<string>) => (forms.get(shape) ?? [shape]).some((f) => set.has(f));
  const have = [...new Set(listed.map(pathShape))];
  const segs = have.map((d) => d.split('/').filter(Boolean));
  const common: string[] = [];
  for (let i = 0; segs.length && segs.every((x) => x.length > i && x[i] === segs[0][i]); i++)
    common.push(segs[0][i]);
  const sets = [''];
  for (let i = 1; i <= common.length; i++) sets.push(`/${common.slice(0, i).join('/')}`);
  let best = new Set(have);
  let bestHits = shapes.filter((r) => hit(r, best)).length;
  for (const base of sets.slice(1)) {
    const strip = new Set(have.map((d) => d.slice(base.length) || '/'));
    const hits = shapes.filter((r) => hit(r, strip)).length;
    if (hits > bestHits) {
      best = strip;
      bestHits = hits;
    }
  }
  return shapes.filter((r) => !hit(r, best));
}

/**
 * Every gap of the plan in `root` (see PlanGap). Reads detect.json, discovery.json and runs the route readers and the
 * registered screen readers.
 */
export function planGaps(root: string, plan: Plan | undefined): PlanGap[] {
  const out: PlanGap[] = [];
  const h = path.join(root, HARNESS_DIR);
  const detect = readIfThere(path.join(h, 'detect.json')) as { notes?: unknown[] } | undefined;
  for (const n of detect?.notes ?? [])
    if (typeof n === 'string') out.push({ kind: 'detect-note', text: n, reason: n });

  const discovery = readIfThere(path.join(h, 'discovery.json')) as DiscoveryFile | undefined;
  for (const s of discovery?.stacks ?? []) {
    const reader = s.frameworkId ? ROUTE_READERS[s.frameworkId] : undefined;
    const screens = s.frameworkId ? SCREEN_READERS.find(s.frameworkId) : undefined;
    const dir = s.dir ? insideRoot(root, s.dir) : undefined;
    if (!dir || !fs.existsSync(dir)) continue;
    if (!reader) {
      if (screens) out.push(...screenGaps(s, dir, screens));
      continue;
    }
    let d: ReturnType<typeof discoverRoutes>;
    try {
      d = discoverRoutes(dir, reader);
    } catch (e) {
      const failed = `rwa routes failed: ${(e as Error).message}`;
      out.push({ kind: 'reader-warning', stack: s.dir, text: failed, reason: failed });
      continue;
    }
    if (!d) continue;
    for (const w of d.warnings) out.push({ kind: 'reader-warning', stack: s.dir, text: w, reason: w });
    const found = [
      ...d.pages.filter((p) => p.router !== 'heuristic').map((p) => p.route),
      ...d.apiRoutes.map((r) => r.route),
    ];
    const listed = [
      ...(s.surface?.routes ?? []).map((r) => r.path ?? ''),
      ...(s.surface?.screens ?? []).map((x) => x.route ?? ''),
    ].filter(Boolean);
    for (const r of unlisted(found, listed))
      out.push({
        kind: 'not-in-discovery',
        stack: s.dir,
        text: r,
        reason: 'found by rwa routes, not listed in discovery.json',
      });
  }

  for (const u of discovery?.unknowns ?? [])
    if (u.question)
      out.push({
        kind: 'open-question',
        stack: u.stack,
        text: u.question,
        reason: `not answered in discovery.json${u.blocks && u.blocks !== 'none' ? ` (blocks ${u.blocks})` : ''}`,
      });

  for (const o of plan?.out_of_scope ?? [])
    out.push({
      kind: 'out-of-scope',
      text: `${o.what}${o.routes?.length ? ` [${o.routes.join(', ')}]` : ''}`,
      reason: o.reason?.trim() || 'no reason written in plan.json',
    });
  return out;
}

/** A screen name as a comparable word: `HomeScreen`, `home-screen` and `home_screen` give `homescreen`. */
const nameShape = (n: string): string => n.toLowerCase().replace(/[^a-z0-9]/g, '');

/** An app route as a path: a custom-scheme deep link (`myapp://habit/{id}`) keeps its host as the first segment. */
const appPath = (r: string): string =>
  /^[a-z][a-z0-9+.-]*:\/\//i.test(r) && !/^https?:/i.test(r) ? r.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '/') : r;

/**
 * Gaps of one app stack: the screen reader's warnings and the screens it found that discovery.json lists under no
 * route or screen. A screen counts as listed when its route has the shape of a listed route (deep links included) or
 * its name is the name or route of a listed screen (React Navigation screens without a path, Flutter widget routes).
 */
function screenGaps(
  s: NonNullable<DiscoveryFile['stacks']>[number],
  dir: string,
  r: ScreenReader,
): PlanGap[] {
  const at = { stack: s.dir, reader: r.command };
  let d: ScreenReading;
  try {
    d = r.read(dir);
  } catch (e) {
    const failed = `${r.command} failed: ${(e as Error).message}`;
    return [{ kind: 'reader-warning', ...at, text: failed, reason: failed }];
  }
  const out: PlanGap[] = d.warnings.map((w) => ({ kind: 'reader-warning', ...at, text: w, reason: w }));
  const listedScreens = s.surface?.screens ?? [];
  const listed = [
    ...(s.surface?.routes ?? []).map((x) => x.path ?? ''),
    ...listedScreens.map((x) => x.route ?? ''),
  ]
    .filter(Boolean)
    .map(appPath);
  const names = new Set(
    listedScreens
      .flatMap((x) => [x.name ?? '', x.route ?? ''])
      .map(nameShape)
      .filter(Boolean),
  );
  const isPath = (x: { route: string }) => x.route.startsWith('/');
  const byName = (x: { route: string; name?: string }) =>
    [x.name, isPath(x) ? undefined : x.route].some((n) => n && names.has(nameShape(n)));
  const rest = d.screens.filter((x) => !byName(x));
  const missing = new Set(
    unlisted(
      rest.filter(isPath).map((x) => x.route),
      listed,
    ),
  );
  const seen = new Set<string>();
  for (const x of rest) {
    const shown = isPath(x) ? pathShape(x.route) : x.route;
    if ((isPath(x) && !missing.has(shown)) || seen.has(shown)) continue;
    seen.add(shown);
    const name = x.name && nameShape(x.name) !== nameShape(shown) ? ` (${x.name})` : '';
    out.push({
      kind: 'not-in-discovery',
      ...at,
      text: `${shown}${name}`,
      reason: `found by ${r.command}, not listed in discovery.json`,
    });
  }
  return out;
}

const LABEL: Record<PlanGap['kind'], string> = {
  'detect-note': 'rwa detect',
  'reader-warning': 'rwa routes',
  'not-in-discovery': 'not mapped',
  'open-question': 'open question',
  'out-of-scope': 'out of scope',
};

/** One line per gap: `<label> (<stack>): <text>: <reason>`; the reason is never left out. */
export const gapLines = (gaps: PlanGap[]): string[] =>
  gaps.map((g) => {
    const label = `${g.kind === 'reader-warning' && g.reader ? g.reader : LABEL[g.kind]}${g.stack && g.stack !== '.' ? ` (${g.stack})` : ''}`;
    return g.reason === g.text ? `${label}: ${g.text}` : `${label}: ${g.text}: ${g.reason}`;
  });
