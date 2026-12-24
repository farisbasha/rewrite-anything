import fs from 'node:fs';
import path from 'node:path';

import { readText, SKIP_DIRS } from '../assess/detect.js';
import type { Evidence, Param } from './types.js';

/** Blanks `//` and block comments, keeping every offset and newline (so line numbers stay right). */
export function maskComments(s: string): string {
  const out = s.split('');
  let i = 0;
  const n = s.length;
  while (i < n) {
    const ch = s[i];
    const nx = s[i + 1];
    if (ch === '/' && nx === '/') {
      while (i < n && s[i] !== '\n') out[i++] = ' ';
    } else if (ch === '/' && nx === '*') {
      while (i < n && !(s[i] === '*' && s[i + 1] === '/')) {
        if (s[i] !== '\n') out[i] = ' ';
        i++;
      }
      if (i < n) {
        out[i] = ' ';
        out[i + 1] = ' ';
        i += 2;
      }
    } else if (ch === '"' || ch === "'") {
      const e = strEnd(s, i);
      i = e < 0 ? i + 1 : e;
    } else if (ch === '`') {
      i = skipTemplate(s, i);
    } else i++;
  }
  return out.join('');
}

function skipTemplate(s: string, i: number): number {
  i++;
  while (i < s.length && s[i] !== '`') {
    if (s[i] === '\\') i += 2;
    else if (s[i] === '$' && s[i + 1] === '{') {
      const e = matchBracket(s, i + 1);
      i = e < 0 ? s.length : e;
    } else i++;
  }
  return i + 1;
}

/** Index just after the bracket that closes the one at `i`, or -1. Skips strings and templates. */
export function matchBracket(s: string, i: number): number {
  let depth = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === '"' || ch === "'") {
      const e = strEnd(s, i);
      i = e < 0 ? i + 1 : e;
      continue;
    }
    if (ch === '`') {
      i = skipTemplate(s, i);
      continue;
    }
    if (ch === '(' || ch === '[' || ch === '{') depth++;
    else if (ch === ')' || ch === ']' || ch === '}') {
      depth--;
      if (depth === 0) return i + 1;
    }
    i++;
  }
  return -1;
}

/** Top-level comma separated pieces between `start` and `end` (exclusive), as [from, to) offsets. */
export function splitTop(s: string, start: number, end: number): [number, number][] {
  const out: [number, number][] = [];
  let from = start;
  let i = start;
  while (i < end) {
    const ch = s[i];
    if (ch === '"' || ch === "'" || ch === '`' || ch === '(' || ch === '[' || ch === '{') {
      const e =
        ch === '"' || ch === "'" ? strEnd(s, i) : ch === '`' ? skipTemplate(s, i) : matchBracket(s, i);
      if (e < 0) {
        i++; // a lone apostrophe in JSX text is not a string
        continue;
      }
      i = e;
      continue;
    }
    if (ch === ',') {
      out.push([from, i]);
      from = i + 1;
    }
    i++;
  }
  if (s.slice(from, end).trim()) out.push([from, end]);
  return out;
}

/** Index after the closing quote on the same line, or -1 (a lone apostrophe in JSX text). */
function strEnd(s: string, i: number): number {
  const q = s[i];
  let k = i + 1;
  while (k < s.length && s[k] !== '\n') {
    if (s[k] === '\\') k += 2;
    else if (s[k] === q) return k + 1;
    else k++;
  }
  return -1;
}

/** One source file: raw text, comment-masked text and offset -> line lookup. */
export class Src {
  readonly text: string;
  private readonly starts: number[] = [0];
  constructor(
    readonly rel: string,
    readonly raw: string,
  ) {
    this.text = maskComments(raw);
    for (let i = 0; i < raw.length; i++) if (raw[i] === '\n') this.starts.push(i + 1);
  }
  lineAt(offset: number): number {
    let lo = 0;
    let hi = this.starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (this.starts[mid] <= offset) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  }
  ev(offset: number): Evidence {
    return { file: this.rel, line: this.lineAt(offset) };
  }
  /** Leading directives (`'use client'`, `'use strict'`) before any other code. */
  directives(): string[] {
    const m = /^\s*((?:(['"])[\w -]+\2;?\s*)+)/.exec(this.text);
    return m ? [...m[1].matchAll(/(['"])([\w -]+)\1/g)].map((x) => x[2]) : [];
  }
}

const TEST_FILE =
  /(\.|\/)(test|spec|stories|story)\.[jt]sx?$|(^|\/)(__tests__|__mocks__|cypress|e2e|\.storybook)\//;
const EXTRA_SKIP = new Set(['out', 'tmp', '.turbo']);

/** Marks the file limit in a `skipped` list. */
const STOPPED = '\0stopped-after:';

/**
 * Sorted relative posix paths below `root` with one of `exts`. Bounded, skips dependency/build folders. Folders it
 * cannot list go to `skipped` (with a trailing slash).
 */
export function listFiles(root: string, exts: string[], limit = 8000, skipped?: string[]): string[] {
  const out: string[] = [];
  const stack = [root];
  while (stack.length && out.length < limit) {
    const dir = stack.pop() as string;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      skipped?.push(`${path.relative(root, dir).split(path.sep).join('/') || '.'}/`);
      continue;
    }
    for (const e of entries) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (!e.name.startsWith('.') && !SKIP_DIRS.has(e.name) && !EXTRA_SKIP.has(e.name)) stack.push(p);
      } else if (e.isFile() && exts.some((x) => e.name.endsWith(x))) {
        const rel = path.relative(root, p).split(path.sep).join('/');
        if (!TEST_FILE.test(rel)) out.push(rel);
      }
    }
  }
  if (out.length > limit || (out.length === limit && stack.length)) skipped?.push(`${STOPPED}${limit}`);
  return out.sort().slice(0, limit);
}

export const CODE_EXTS = ['.tsx', '.ts', '.jsx', '.js', '.mjs', '.cjs'];

/** Reads and indexes source files (max 400 KB each). Files it cannot read, or larger ones, go to `skipped`. */
export function loadSources(root: string, rels: string[], skipped?: string[]): Src[] {
  const out: Src[] = [];
  for (const rel of rels) {
    const t = readText(path.join(root, rel), 400_000);
    if (t !== undefined) out.push(new Src(rel, t));
    else skipped?.push(rel);
  }
  return out;
}

/** The reader warning for files and folders it could not read, or undefined when there are none. */
export function unreadWarning(skipped: string[]): string | undefined {
  const stop = skipped.find((x) => x.startsWith(STOPPED));
  const files = skipped.filter((x) => !x.startsWith(STOPPED));
  const out: string[] = [];
  if (stop) out.push(`Stopped after ${stop.slice(STOPPED.length)} source files: the rest were not read.`);
  if (files.length) {
    const n = files.length === 1 ? '' : 's';
    const list = `${files.slice(0, 10).join(', ')}${files.length > 10 ? ', ...' : ''}`;
    out.push(
      `Could not read ${files.length} file${n} or folder${n} (unreadable, or larger than 400 KB), so their routes were not read: ${list}.`,
    );
  }
  return out.length ? out.join(' ') : undefined;
}

/** Line (1-based) of the first line of package.json that mentions `"name"`, or 1. */
export function manifestLine(root: string, name: string): number {
  const t = readText(path.join(root, 'package.json')) ?? '';
  const idx = t.indexOf(`"${name}"`);
  if (idx < 0) return 1;
  return t.slice(0, idx).split('\n').length;
}

export const byEvidence = (a: Evidence, b: Evidence): number =>
  a.file.localeCompare(b.file) || a.line - b.line;

export function dedupeEvidence(list: Evidence[]): Evidence[] {
  const seen = new Set<string>();
  const out: Evidence[] = [];
  for (const e of [...list].sort(byEvidence)) {
    const k = `${e.file}:${e.line}`;
    if (!seen.has(k)) {
      seen.add(k);
      out.push(e);
    }
  }
  return out;
}

export const slugify = (s: string): string =>
  s
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase() || 'root';

/**
 * Bracket params of a file-based route: `[x]`, `[...x]`, `[[...x]]`, `[[x]]` (one optional segment), `[x=matcher]`
 * (SvelteKit) and a bare `[...]` (param `_`). A new regex each call, so callers never share `lastIndex`.
 */
export const bracketParamRe = (): RegExp =>
  /\[\[\.\.\.([^\]]+)\]\]|\[\[([^\]]+)\]\]|\[\.\.\.([^\]]*)\]|\[([^\]]+)\]/g;

export function bracketParams(route: string): Param[] {
  const out: Param[] = [];
  for (const m of route.matchAll(bracketParamRe())) {
    const raw = m[1] ?? m[2] ?? m[3] ?? m[4] ?? '';
    const kind: Param['kind'] =
      m[1] !== undefined
        ? 'optional-catch-all'
        : m[2] !== undefined
          ? 'optional'
          : m[3] !== undefined
            ? 'catch-all'
            : 'dynamic';
    const eq = raw.indexOf('=');
    const p: Param = { name: (eq < 0 ? raw : raw.slice(0, eq)) || '_', kind };
    if (eq >= 0) p.matcher = raw.slice(eq + 1);
    out.push(p);
  }
  return out;
}

/** Test, story and mock files (`x.test.ts`, `__tests__/`, `e2e/`, ...), which are not app code. */
export const isTestFile = (rel: string): boolean => TEST_FILE.test(rel);

/**
 * Every file below `root/sub` with one of `exts`, sorted, as paths relative to `root`. Unlike `listFiles` it keeps
 * every folder (`.well-known`, `build`, `ios`, `e2e`, ...) except `node_modules`, because in a routes folder a folder
 * name is a URL. Bounded like `listFiles`; folders it cannot list go to `skipped`.
 */
export function listTree(
  root: string,
  sub: string,
  exts: string[],
  limit = 8000,
  skipped?: string[],
): string[] {
  const out: string[] = [];
  const stack = [path.join(root, sub)];
  while (stack.length && out.length < limit) {
    const dir = stack.pop() as string;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      if (dir !== path.join(root, sub))
        skipped?.push(`${path.relative(root, dir).split(path.sep).join('/')}/`);
      continue;
    }
    for (const e of entries) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (e.name !== 'node_modules') stack.push(p);
      } else if (e.isFile() && exts.some((x) => e.name.endsWith(x)))
        out.push(path.relative(root, p).split(path.sep).join('/'));
    }
  }
  if (out.length >= limit && stack.length) skipped?.push(`${STOPPED}${limit}`);
  return out.sort().slice(0, limit);
}

/** Blanks `<!-- -->` comments in a component file (Svelte, Vue), keeping every offset and newline. */
export function blankHtmlComments(s: string): string {
  return s.replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' '));
}
