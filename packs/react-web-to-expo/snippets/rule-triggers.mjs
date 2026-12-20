#!/usr/bin/env node
// Lists the pack rules the original's source touches, with the first places that touch each one.
// Usage: node packs/react-web-to-expo/snippets/rule-triggers.mjs <original-src-dir> [--json]
// Reads .css .scss .html .js .jsx .ts .tsx under the folder (not node_modules, dist, build). It reads the source, never a capture.
// The output is the porter's self-check list (checklists/fidelity.md, fidelity.09): every id needs a line in RULES.md saying where
// the port applies it, or why it does not apply. A trigger is a hint that a rule may apply, not proof that it does.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const EXT = new Set(['.css', '.scss', '.html', '.js', '.jsx', '.ts', '.tsx', '.mjs']);
const SKIP = new Set(['node_modules', 'dist', 'build', '.git', 'coverage', '.next']);

/** [rule ids, what it is, pattern]. Patterns run per line; `block` ones run on a whole file. */
export const TRIGGERS = [
  [['a11y.11'], 'a count or badge inside a control', /<button\b[^>]*>(?:(?!<\/button>)[\s\S]){0,400}?\{[^}]*&&\s*<span/g, 'block'],
  [['a11y.02', 'a11y.05'], 'aria-hidden', /aria-hidden/],
  [['a11y.06'], 'screen-reader-only text', /\b(sr-only|visually-hidden|VisuallyHidden)\b|clip:\s*rect/],
  [['a11y.07'], 'the active link of a nav', /\bNavLink\b|aria-current/],
  [['a11y.08'], 'a toggle button', /aria-pressed/],
  [['a11y.09'], 'a declared state', /aria-(selected|checked|expanded)/],
  [['a11y.10'], 'an off-canvas menu or drawer', /translateX\(-100%\)|\b(off-?canvas|drawer|sidebar)\b/i],
  [['layout.05'], 'box-shadow', /box-shadow/],
  [['layout.06', 'layout.18'], 'a CSS gradient', /(linear|radial|conic)-gradient\(/],
  [['layout.08', 'layout.09', 'text.13', 'text.14'], 'a symbol or emoji as text', /[\u2190-\u27bf\u{1f300}-\u{1faff}]/u],
  [['text.14'], 'a glyph element before a label', /<(span|i|b)\b[^>]*>\s*(?:[^\w\s<{]{1,3}|\{[^}]*(?:Icon|icon|ico)[^}]*\}|<[A-Z]\w*\s[^>]*\/>)\s*<\/\1>\s*(?:[\w{]|<(?:strong|span|b)\b)/],
  [['text.07'], 'text-transform', /text-transform|\b(uppercase|capitalize|lowercase)\b/],
  [['text.08'], 'letter-spacing', /letter-spacing|\btracking-/],
  [['text.10'], 'text-decoration', /text-decoration|line-through|\bunderline\b/],
  [['stack.09'], 'a fixed dialog, toast or bar', /position:\s*fixed|\bfixed\b.*\binset-0\b/],
  [['stack.10'], 'a sticky header', /position:\s*sticky|\bsticky\b/],
  [['stack.08'], 'a scrolling box', /overflow(-y)?:\s*(auto|scroll)/],
  [['form.05', 'form.10', 'form.13'], 'a select', /<select\b/],
  [['form.12', 'form.13'], 'a date field', /type=["']date["']/],
  [['form.06'], 'a checkbox or radio', /type=["'](checkbox|radio)["']/],
  [['form.07'], 'a placeholder', /placeholder/],
  [['form.14'], 'a native control the CSS may not style', /<(button|select|textarea)\b/],
  [['form.09'], 'a validation message', /\b(setErr|setError|errors?\.)\w*/],
  [['form.11'], 'a dialog', /role=["']dialog["']|<dialog\b|\bModal\b/],
  [['determinism.01'], 'dates', /new Date\(|Date\.now\(/],
  [['determinism.02', 'determinism.10'], 'Math.random', /Math\.random\(/],
  [['determinism.08'], 'an id that is not drawn', /randomUUID|Date\.now\(\)\.toString/],
  [['determinism.03', 'determinism.06'], 'storage', /localStorage|sessionStorage/],
  [['determinism.07'], 'locale formatting', /toLocale\w*String|Intl\./],
  [['determinism.09'], 'a timeout', /setTimeout\(/],
  [['routing.01', 'routing.03', 'routing.12'], 'routes', /<Route\b|createBrowserRouter/],
  [['routing.06', 'routing.07', 'routing.10', 'determinism.10'], 'navigation (react-router draws a key per navigation)', /\buseNavigate\b|<Navigate\b/],
  [['tw.01'], 'Tailwind', /@tailwind|@import\s+["']tailwindcss|className=["'][^"']*\b(p|m|gap|px|py)-\d/],
];

function* files(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) yield* files(p);
    else if (EXT.has(extname(name)) && s.size < 2_000_000) yield p;
  }
}

/** { id: { by: { what: ['file:line', ...] }, count } } for a source folder. */
export function scan(root) {
  const out = new Map();
  const hit = (ids, what, where) => {
    for (const id of ids) {
      const e = out.get(id) ?? { by: {}, count: 0 };
      e.count++;
      const h = (e.by[what] ??= []);
      if (h.length < 3 && !h.includes(where)) h.push(where);
      out.set(id, e);
    }
  };
  for (const f of files(root)) {
    const text = readFileSync(f, 'utf8');
    const rel = relative(root, f);
    const lines = text.split('\n');
    for (const [ids, what, re, mode] of TRIGGERS) {
      if (mode === 'block') {
        for (const m of text.matchAll(re)) hit(ids, what, `${rel}:${text.slice(0, m.index).split('\n').length}`);
        continue;
      }
      lines.forEach((line, i) => {
        if (re.test(line)) hit(ids, what, `${rel}:${i + 1}`);
      });
    }
  }
  return new Map([...out].sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true })));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = process.argv[2];
  if (!root) {
    console.error('usage: rule-triggers.mjs <original-src-dir> [--json]');
    process.exit(2);
  }
  const found = scan(root);
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(Object.fromEntries(found), null, 2));
  } else {
    console.log('| rule | touched by | first places in the original | applied in the port at (or why not) |');
    console.log('|---|---|---|---|');
    for (const [id, e] of found) {
      const by = Object.entries(e.by);
      console.log(`| ${id} | ${by.map(([w]) => w).join('; ')} (${e.count}) | ${by.map(([, h]) => h.join(', ')).join('; ')} | |`);
    }
  }
}
