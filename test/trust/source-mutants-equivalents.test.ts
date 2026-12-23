import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { commentRanges, inComment } from '../../src/modes/trust/mutate/comments.js';
import { EQUIVALENTS, equivalentOf } from '../../src/modes/trust/mutate/equivalents.js';
import { findSites } from '../../src/modes/trust/mutate/plan.js';
import { API_RULES } from '../../src/modes/trust/mutate/rules-api.js';
import { WEB_RULES } from '../../src/modes/trust/mutate/rules-web.js';

/** The texts of every comment `commentRanges` finds. */
const comments = (text: string, file: string): string[] =>
  commentRanges(text, file).map(([s, e]) => text.slice(s, e));

/** Sites of one rule in a throw-away port folder holding `files`. */
const sitesIn = (family: 'api' | 'web', files: Record<string, string>, rule: string) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-mutants-eq-'));
  try {
    for (const [f, text] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
      fs.writeFileSync(path.join(dir, f), text);
    }
    const rules = (family === 'api' ? API_RULES : WEB_RULES).filter((r) => r.id === rule);
    assert.equal(rules.length, 1, `no rule ${rule}`);
    return findSites(dir, family, rules);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
};

// --- comments, per language ---

test('comments: JavaScript and TypeScript line and block comments, not slashes inside strings', () => {
  const src = [
    'const a = "/api/*"; // one',
    "const b = 'http://x/*y'; /* two */",
    'const c = `a // ${d /* three */} b /* not */`;',
    '/**',
    ' * four',
    ' */',
    'const e = 6 / 2; // five',
  ].join('\n');
  assert.deepEqual(comments(src, 'src/a.ts'), [
    '// one',
    '/* two */',
    '/* three */',
    '/**\n * four\n */',
    '// five',
  ]);
  assert.deepEqual(comments(src, 'src/a.mjs'), comments(src, 'src/a.ts'));
});

test('comments: a regular-expression literal holding // or a quote is code', () => {
  const src = "const u = s.replace(/https?:\\/\\//, ''); const q = /'/.test(s); // real";
  assert.deepEqual(comments(src, 'a.js'), ['// real']);
});

test('comments: JSX comments in braces; closing tags and apostrophes in text are not comments', () => {
  const src = ['<div>', "  Don't have an account?", '  {/* Sign in link */}', '  </div>{/* after */}'].join(
    '\n',
  );
  assert.deepEqual(comments(src, 'Page.tsx'), ['/* Sign in link */', '/* after */']);
  assert.deepEqual(comments(src, 'Page.jsx'), comments(src, 'Page.tsx'));
});

test('comments: CSS has only block comments (a URL is not a comment), SCSS also has // after a space', () => {
  const css = '/* top */\na { background: url(http://x/y.png); color: #fff; /* end */ }';
  assert.deepEqual(comments(css, 'a.css'), ['/* top */', '/* end */']);
  const scss = 'a { background: url(http://x); }\n// note\n$x: 1; // more';
  assert.deepEqual(comments(scss, 'a.scss'), ['// note', '// more']);
});

test('comments: # in Python, Ruby and YAML; shell only after a space', () => {
  assert.deepEqual(comments('x = "a#b"  # note', 'a.py'), ['# note']);
  assert.deepEqual(comments("puts 'a#b' # note", 'a.rb'), ['# note']);
  assert.deepEqual(comments('k: "#v" # note', 'a.yml'), ['# note']);
  assert.deepEqual(comments('echo ${#x} # note', 'a.sh'), ['# note']);
});

test('comments: C-like languages and PHP', () => {
  assert.deepEqual(comments('s := "a//b" // note\n/* b */', 'main.go'), ['// note', '/* b */']);
  assert.deepEqual(comments("$a = 'x#y'; # one\n// two", 'a.php'), ['# one', '// two']);
});

test('comments: unknown file kinds have none', () => {
  assert.deepEqual(commentRanges('// x\n# y\n/* z */', 'notes.txt'), []);
});

test('inComment: a match anchored at the line start counts by its first non-space character', () => {
  const src = 'a();\n  // b();\n  c(); // d\n';
  const r = commentRanges(src, 'x.js');
  const at = (s: string) => src.indexOf(s);
  assert.equal(inComment(src, r, at('  // b'), at('b();') + 4), true);
  assert.equal(inComment(src, r, at('  c()'), at('c()') + 4), false);
  assert.equal(inComment(src, r, at('d'), at('d') + 1), true);
});

// --- findSites skips comments in every family ---

test('findSites: an API rule never plants in a // line or a /* */ block', () => {
  const sites = sitesIn(
    'api',
    {
      'src/filter.ts': [
        '// the contract is {errors: {body: [message]}}',
        '/* also {errors: {body: [other]}} */',
        'res.status(500).json({ errors: { body: [error.message] } });',
      ].join('\n'),
    },
    'error-envelope',
  );
  assert.deepEqual(
    sites.map((s) => s.line),
    [3],
  );
});

test('findSites: web rules never plant in CSS or JSX comments', () => {
  const css = '/*\n  padding: 8px;\n*/\n.a {\n  padding: 8px;\n}\n';
  assert.deepEqual(
    sitesIn('web', { 'src/a.css': css }, 'css-spacing').map((s) => s.line),
    [5],
  );
  const tsx = [
    'export const A = () => (',
    '  <p>',
    '    {/*',
    '    Commented out sentence that is long enough',
    '    */}',
    '    Visible sentence that is long enough',
    '  </p>',
    ');',
  ].join('\n');
  assert.deepEqual(
    sitesIn('web', { 'src/A.tsx': tsx }, 'jsx-text-line').map((s) => s.line),
    [6],
  );
});

// --- known equivalents ---

test('every known equivalent names existing rules and gives a one-line reason', () => {
  const ids = new Set([...API_RULES, ...WEB_RULES].map((r) => r.id));
  for (const e of EQUIVALENTS) {
    assert.ok(e.rules.length && e.rules.every((r) => ids.has(r)), `${e.id}: unknown rule`);
    assert.ok(e.reason.length > 20 && !e.reason.includes('\n'), `${e.id}: needs a one-line reason`);
  }
  assert.equal(new Set(EQUIVALENTS.map((e) => e.id)).size, EQUIVALENTS.length);
});

const typeSites = (code: string) =>
  sitesIn('api', { 'src/app.ts': code }, 'content-type-call').map((s) => s.line);

test('equivalent: an HTML .type() before an Express res.send(string) is skipped', () => {
  // express-to-nestjs: a chain over several lines, sending a template literal
  assert.deepEqual(
    typeSites(
      [
        'return res',
        '  .status(404)',
        '  .set({ "X-Content-Type-Options": "nosniff" })',
        '  .type("text/html; charset=utf-8")',
        '  .send(`<pre>Cannot ${req.method}</pre>`);',
      ].join('\n'),
    ),
    [],
  );
  // django-to-express: a value cast as string
  assert.deepEqual(
    typeSites("else res.status(r.status).type('text/html; charset=utf-8').send(r.body as string);"),
    [],
  );
  assert.deepEqual(typeSites("res.type('html').send('<p>x</p>');"), []);
});

test('equivalent: other .type() calls are still planted', () => {
  // a JSON type: send(string) would answer text/html instead
  assert.deepEqual(
    typeSites("res.status(200).type('application/json; charset=utf-8').send(JSON.stringify(b));"),
    [1],
  );
  // a plain-text type
  assert.deepEqual(typeSites("res.type('text/plain').send('ok');"), [1]);
  // a body that may be an object or a Buffer
  assert.deepEqual(typeSites("res.type('text/html').send(body);"), [1]);
  // Fastify: a string reply defaults to text/plain, so the HTML type is not redundant
  assert.deepEqual(
    typeSites("return reply.code(404).type('text/html; charset=utf-8').send('<p>x</p>');"),
    [1],
  );
  // an earlier setter already chose another Content-Type, which would stay
  assert.deepEqual(typeSites("res.set({ 'Content-Type': 'text/plain' }).type('text/html').send('x');"), [1]);
  // the type is not followed by send
  assert.deepEqual(typeSites("res.type('text/html');\nres.end('<p>x</p>');"), [1]);
});

const swapSites = (lines: string[]) =>
  sitesIn('web', { 'src/Nav.tsx': `const all = [\n${lines.join('\n')}\n];\n` }, 'swap-adjacent-objects').map(
    (s) => s.line,
  );

test('equivalent: entries for two different audiences are never swapped', () => {
  assert.deepEqual(
    swapSites([
      "  { name: 'register', title: 'Sign up', display: 'anonym' },",
      "  { name: 'create-article', title: 'New Post', display: 'authorized' },",
    ]),
    [],
  );
});

test('equivalent: entries that can be shown together are still swapped', () => {
  // same audience
  assert.deepEqual(
    swapSites([
      "  { name: 'login', title: 'Sign in', display: 'anonym' },",
      "  { name: 'register', title: 'Sign up', display: 'anonym' },",
    ]),
    [2],
  );
  // one of them is shown to everyone
  assert.deepEqual(
    swapSites([
      "  { name: 'home', title: 'Home', display: 'all' },",
      "  { name: 'login', title: 'Sign in', display: 'anonym' },",
    ]),
    [2],
  );
  // no audience key at all
  assert.deepEqual(swapSites(["  { name: 'a', title: 'A' },", "  { name: 'b', title: 'B' },"]), [2]);
});

test('equivalentOf only applies an entry to its own rules', () => {
  const m = /\.type\("text\/html"\)/g.exec('res.type("text/html").send("x")') as RegExpExecArray;
  assert.ok(equivalentOf('content-type-call', m, 'a.ts'));
  assert.equal(equivalentOf('header-call', m, 'a.ts'), undefined);
});

test('header-set-object: drops an Express res.set({ headers }) but never a model .set({ fields })', () => {
  const sites = sitesIn(
    'api',
    {
      'src/app.ts': [
        'res.status(404).set({ "Content-Security-Policy": "default-src \'none\'", "X-Content-Type-Options": "nosniff" }).send("x");',
        'article.set({ title: body.title, description: body.description });',
        'res.set({ "Cache-Control": "no-store" }).json({ a: 1 });',
        "// res.set({ 'Cache-Control': 'no-store' });",
      ].join('\n'),
    },
    'header-set-object',
  );
  assert.deepEqual(
    sites.map((s) => [s.line, s.after]),
    [
      [1, ''],
      [3, ''],
    ],
  );
});

// --- knex sort order (issue #1001) ---

const KNEX = [
  "const a = db('c').where({ x: 1 }).orderBy('created', 'desc').orderBy('id', 'desc');",
  "const b = db('c').orderBy('a.created_at', 'asc').orderBy('a.id');",
  "const c = db('c').orderBy('title', 'desc').orderBy('id', 'desc');",
  "const d = db('t').orderBy('id');",
  "const e = db('t').orderBy('name', 'asc');",
].join('\n');

const planted = (rule: string) =>
  sitesIn('api', { 'src/q.ts': KNEX }, rule).map((s) => `${s.line}: ${s.before} -> ${s.after}`);

test('sort order: the first key is flipped in both directions, a key after a server timestamp is not', () => {
  assert.deepEqual(planted('order-knex'), [
    "1: .orderBy('created', 'desc' -> .orderBy('created', 'asc'",
    "3: .orderBy('title', 'desc' -> .orderBy('title', 'asc'",
    "3: .orderBy('id', 'desc' -> .orderBy('id', 'asc'",
  ]);
  assert.deepEqual(planted('order-knex-ascending'), [
    "2: .orderBy('a.created_at', 'asc') -> .orderBy('a.created_at', 'desc')",
    "4: .orderBy('id') -> .orderBy('id', 'desc')",
    "5: .orderBy('name', 'asc') -> .orderBy('name', 'desc')",
  ]);
});

test('sort order: the skipped secondary flips are named as known equivalents', () => {
  const eq = EQUIVALENTS.find((e) => e.id === 'knex-secondary-sort-after-server-timestamp');
  assert.ok(eq);
  assert.deepEqual(eq.rules.sort(), ['order-knex', 'order-knex-ascending']);
  const rule = API_RULES.find((r) => r.id === 'order-knex');
  assert.ok(rule);
  const text = "q.orderBy('updatedAt', 'desc')\n  .orderBy('id', 'desc')";
  const ms = [...text.matchAll(new RegExp(rule.pattern.source, 'g'))];
  assert.equal(ms.length, 2);
  assert.equal(equivalentOf('order-knex', ms[0], 'a.ts'), undefined);
  assert.equal(equivalentOf('order-knex', ms[1], 'a.ts')?.id, eq.id);
});
