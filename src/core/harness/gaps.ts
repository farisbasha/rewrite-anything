import fs from 'node:fs';
import path from 'node:path';

import { discoverRoutes, ROUTE_READERS } from '../frameworks/index.js';
import { HARNESS_DIR, insideRoot, readJson } from './layout.js';
import type { Plan } from './plan.js';

/**
 * What the plan does not map yet, shown to the person who approves it (gate G7): every warning of the detector and of
 * the route readers, files a reader could not read, routes or screens a reader found that discovery.json does not list,
 * the open questions of discovery.json and what the plan puts out of scope. Derived from the files on disk, so the list
 * does not depend on the agent having written down its own gaps. Approving the plan accepts these.
 */
export interface PlanGap {
  kind: 'detect-note' | 'reader-warning' | 'not-in-discovery' | 'open-question' | 'out-of-scope';
  /** Stack folder the gap belongs to, when there is one. */
  stack?: string;
  text: string;
}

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
 * A route as a comparable shape: no origin, no hash-router `/#`, no query, every parameter (`:id`, `{id}`, `[id]`,
 * `[...slug]`, `$id`, `*`) as `{}`, no trailing slash.
 */
export function pathShape(route: string): string {
  let p = route
    .trim()
    .replace(/^[a-z][a-z0-9+.-]*:\/\/[^/]*/i, '')
    .replace(/[?].*$/, '');
  p = p.replace(/^\/?#/, '');
  if (!p.startsWith('/')) p = `/${p}`;
  p = p
    .split('/')
    .map((seg) =>
      /^(?::.+|\{.+\}|\[.+\]|\$.*|\*)$/.test(seg) ? '{}' : seg.replace(/\?$/, '').replace(/\{[^}]*\}/g, '{}'),
    )
    .join('/');
  if (p.length > 1) p = p.replace(/\/+$/, '');
  return p || '/';
}

/**
 * Routes a reader found that discovery.json lists under no route or screen. An app under a basename (`/app/about` for
 * the reader's `/about`) counts as listed only when one base starts every listed route of the stack and explains more
 * found routes than no base does; the base itself is then the root page.
 */
export function unlisted(found: string[], listed: string[]): string[] {
  const shapes = [...new Set(found.map(pathShape))];
  const have = [...new Set(listed.map(pathShape))];
  const segs = have.map((d) => d.split('/').filter(Boolean));
  const common: string[] = [];
  for (let i = 0; segs.length && segs.every((x) => x.length > i && x[i] === segs[0][i]); i++)
    common.push(segs[0][i]);
  const sets = [''];
  for (let i = 1; i <= common.length; i++) sets.push(`/${common.slice(0, i).join('/')}`);
  let best = new Set(have);
  let bestHits = shapes.filter((r) => best.has(r)).length;
  for (const base of sets.slice(1)) {
    const strip = new Set(have.map((d) => d.slice(base.length) || '/'));
    const hits = shapes.filter((r) => strip.has(r)).length;
    if (hits > bestHits) {
      best = strip;
      bestHits = hits;
    }
  }
  return shapes.filter((r) => !best.has(r));
}

/** Every gap of the plan in `root` (see PlanGap). Reads detect.json, discovery.json and runs the route readers. */
export function planGaps(root: string, plan: Plan | undefined): PlanGap[] {
  const out: PlanGap[] = [];
  const h = path.join(root, HARNESS_DIR);
  const detect = readIfThere(path.join(h, 'detect.json')) as { notes?: unknown[] } | undefined;
  for (const n of detect?.notes ?? []) if (typeof n === 'string') out.push({ kind: 'detect-note', text: n });

  const discovery = readIfThere(path.join(h, 'discovery.json')) as DiscoveryFile | undefined;
  for (const s of discovery?.stacks ?? []) {
    const reader = s.frameworkId ? ROUTE_READERS[s.frameworkId] : undefined;
    const dir = s.dir ? insideRoot(root, s.dir) : undefined;
    if (!reader || !dir || !fs.existsSync(dir)) continue;
    let d: ReturnType<typeof discoverRoutes>;
    try {
      d = discoverRoutes(dir, reader);
    } catch (e) {
      out.push({ kind: 'reader-warning', stack: s.dir, text: `rwa routes failed: ${(e as Error).message}` });
      continue;
    }
    if (!d) continue;
    for (const w of d.warnings) out.push({ kind: 'reader-warning', stack: s.dir, text: w });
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
        text: `${r}: found by rwa routes, not listed in discovery.json`,
      });
  }

  for (const u of discovery?.unknowns ?? [])
    if (u.question)
      out.push({
        kind: 'open-question',
        stack: u.stack,
        text: `${u.question}${u.blocks && u.blocks !== 'none' ? ` (blocks ${u.blocks})` : ''}`,
      });

  for (const o of plan?.out_of_scope ?? [])
    out.push({
      kind: 'out-of-scope',
      text: `${o.what}${o.routes?.length ? ` [${o.routes.join(', ')}]` : ''}: ${o.reason}`,
    });
  return out;
}

const LABEL: Record<PlanGap['kind'], string> = {
  'detect-note': 'rwa detect',
  'reader-warning': 'rwa routes',
  'not-in-discovery': 'not mapped',
  'open-question': 'open question',
  'out-of-scope': 'out of scope',
};

/** One line per gap: `<label> (<stack>): <text>`. */
export const gapLines = (gaps: PlanGap[]): string[] =>
  gaps.map((g) => `${LABEL[g.kind]}${g.stack && g.stack !== '.' ? ` (${g.stack})` : ''}: ${g.text}`);
