#!/usr/bin/env node
// page-facts: the response normaliser (command adapter, protocol rwa.adapter/0) of the content proof of docusaurus-to-starlight
// (proof/PREREG.md, "Content proof"). The proof asks both builds every address the original's build answers; a Docusaurus page
// and the same page drawn by Starlight never match as HTML (another theme, other class names, other scripts), so an HTML body is
// reduced to the facts a reader and a link depend on, in document order:
//
//   title: the page title (the content's <h1>) and the document <title>
//   h2..h6: every heading of the content: level, id, text
//   link: every link of the content: text and target (the site's origin dropped, a trailing slash and index.html dropped)
//   code: every code block of the content: language (text, txt, plaintext and plain count as none), title, the code itself
//   admonition: the label a reader sees (case ignored), then its content, then "end admonition"
//   embed: every embedded frame (<iframe>): its address and title
//   tabs: the tab labels in order and the one selected first; then each panel ("panel"), its content
//   text: the rest of the content's text, block by block (whitespace collapsed, zero-width spaces dropped)
//   sidebar: every entry a reader sees when the page loads, in order: depth, group or link, label, target, open or closed;
//            the entries of a closed group are not listed (Docusaurus 2 does not render them until the group is opened)
//
// "The content", one rule per side, the same for every page:
//   Docusaurus 2: the doc's `.theme-doc-markdown`; on a page without one, its `main`; on a page without `main`, `.main-wrapper`
//   Starlight:    `main`
// and, on both sides, without the theme's own furniture inside it: heading anchor links (Docusaurus `a.hash-link`, Starlight
// `.sl-anchor-link`), the page footer (`footer`: edit link, last update, tags), previous/next navigation (Docusaurus
// `nav.pagination-nav`, Starlight `.pagination-links`), buttons (copy buttons), scripts, styles and drawings (svg).
// "The sidebar": Docusaurus `nav.menu` (docs) or the blog's `nav[aria-label="Blog recent posts navigation"]` (its title is an
// open group); Starlight `nav.sidebar ul.top-level`.
//
// XML bodies (the sitemap, the feeds, opensearch.xml) are kept whole, except the order of a sitemap's <url> entries (sorted)
// and, in the blog feeds (rss.xml, atom.xml and feed.json), the HTML of each post (`content:encoded`, `content`, `content_html`):
// it is the theme's rendering of the post, reduced to the facts above like a page (PREREG.md, amendment 1).
// A media body becomes the SHA-256 and the length of its text as the runner decoded it. Any other body is returned unchanged.
// Reads JSON requests, one per line, on stdin; writes one JSON response per line on stdout. No dependency. MIT.
import { createHash } from 'node:crypto';
import readline from 'node:readline';

const PROTOCOL = 'rwa.adapter/0';
const NAME = 'docusaurus-starlight-page-facts';
const VERSION = '0.1.0';
const SITE = 'https://testing-library.com'; // `url` of docusaurus.config.js at the pin
const ok = (id, result) => ({ protocol: PROTOCOL, id, ok: true, result });
const fail = (id, code, message) => ({ protocol: PROTOCOL, id, ok: false, error: { code, message } });

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', ndash: '–', mdash: '—',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', laquo: '«', raquo: '»', copy: '©', reg: '®', trade: '™', times: '×',
  middot: '·', bull: '•', deg: '°', rarr: '→', larr: '←' };
export function decode(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (m, e) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? Number.parseInt(e.slice(2), 16) : Number.parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
    }
    return NAMED[e.toLowerCase()] ?? m;
  });
}
const collapse = (s) => s.replace(/[\u200b\u200c\u200d\ufeff]/g, '').replace(/[\s\u00a0]+/g, ' ').trim();

function attrs(src) {
  const out = {};
  for (const m of src.matchAll(/([^\s=/>"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
    const k = m[1].toLowerCase();
    if (!(k in out)) out[k] = decode(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return out;
}

// A small HTML tree: elements {tag, a, kids, up}, text nodes {text}. Enough for the well-formed output of both builds.
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style', 'textarea', 'title']);
export function parse(html) {
  const root = { tag: '#root', a: {}, kids: [], up: null };
  let cur = root;
  const re = /<!--[\s\S]*?-->|<![^>]*>|<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|([^<]+)|</g;
  re.lastIndex = 0;
  let m;
  while ((m = re.exec(html))) {
    if (m[4] !== undefined) { cur.kids.push({ text: decode(m[4]) }); continue; }
    if (m[2] === undefined) { if (m[0] === '<') cur.kids.push({ text: '<' }); continue; }
    const tag = m[2].toLowerCase();
    if (m[1]) {
      let n = cur;
      while (n && n.tag !== tag) n = n.up;
      if (n && n.up) cur = n.up;
      continue;
    }
    const el = { tag, a: attrs(m[3]), kids: [], up: cur };
    cur.kids.push(el);
    if (RAW.has(tag)) {
      const end = html.toLowerCase().indexOf(`</${tag}`, re.lastIndex);
      const stop = end < 0 ? html.length : end;
      el.kids.push({ text: tag === 'title' || tag === 'textarea' ? decode(html.slice(re.lastIndex, stop)) : '' });
      re.lastIndex = stop;
      continue;
    }
    if (!VOID.has(tag) && !/\/\s*$/.test(m[3])) cur = el;
  }
  return root;
}

const cls = (n) => ` ${n.a?.class ?? ''} `;
const has = (n, c) => cls(n).includes(` ${c} `);
const hasPrefix = (n, p) => cls(n).includes(` ${p}`);
function find(n, pred) {
  for (const k of n.kids ?? []) {
    if (k.tag && pred(k)) return k;
    const f = k.tag ? find(k, pred) : null;
    if (f) return f;
  }
  return null;
}
function findAll(n, pred, out = []) {
  for (const k of n.kids ?? []) if (k.tag) { if (pred(k)) out.push(k); findAll(k, pred, out); }
  return out;
}
const SKIP = new Set(['script', 'style', 'template', 'noscript', 'svg', 'math', 'button', 'starlight-tabs-restore']);
function text(n) {
  if (n.text !== undefined) return n.text;
  if (SKIP.has(n.tag) || furniture(n)) return '';
  if (n.tag === 'br') return '\n';
  return n.kids.map(text).join('');
}

/** The theme's own furniture inside the content (see the header): left out on both sides. */
function furniture(n) {
  return (n.tag === 'a' && has(n, 'hash-link')) || has(n, 'sl-anchor-link') || n.tag === 'footer' ||
    (n.tag === 'nav' && has(n, 'pagination-nav')) || has(n, 'pagination-links');
}

export function target(href) {
  let h = href.trim();
  if (h.startsWith(SITE)) h = h.slice(SITE.length) || '/';
  if (/^[a-z]+:|^\/\//i.test(h) || h.startsWith('#')) return h;
  const hash = h.indexOf('#') >= 0 ? h.slice(h.indexOf('#')) : '';
  let p = hash ? h.slice(0, h.indexOf('#')) : h;
  p = p.replace(/\/index\.html$/, '/');
  if (p.length > 1) p = p.replace(/\/+$/, '');
  return p + hash;
}

const NO_LANG = new Set(['', 'text', 'txt', 'plaintext', 'plain']);
function codeFact(n) {
  let lang = '';
  let title = '';
  const lines = [];
  if (n.tag === 'div' && hasPrefix(n, 'expressive-code')) {
    const pre = find(n, (k) => k.tag === 'pre');
    lang = pre?.a['data-language'] ?? '';
    const t = find(n, (k) => k.tag === 'span' && has(k, 'title'));
    title = t ? collapse(text(t)) : '';
    for (const l of findAll(n, (k) => has(k, 'ec-line'))) lines.push(text(l).replace(/\n$/, ''));
  } else {
    const pre = find(n, (k) => k.tag === 'pre');
    lang = (cls(pre ?? n).match(/ language-([^\s]+) /) ?? cls(n).match(/ language-([^\s]+) /) ?? [null, ''])[1];
    const t = find(n, (k) => hasPrefix(k, 'codeBlockTitle'));
    title = t ? collapse(text(t)) : '';
    const tl = findAll(n, (k) => has(k, 'token-line'));
    if (tl.length) for (const l of tl) lines.push(text(l).replace(/\n$/, ''));
    else lines.push(...text(pre ?? n).replace(/\n$/, '').split('\n'));
  }
  lang = NO_LANG.has(lang.toLowerCase()) ? '' : lang.toLowerCase();
  return `code ${lang || '-'}${title ? ` "${title}"` : ''}:\n${lines.map((l) => `  | ${l.replace(/\s+$/, '')}`).join('\n')}`;
}

const BLOCK = new Set(['address', 'article', 'aside', 'blockquote', 'br', 'caption', 'dd', 'details', 'div', 'dl', 'dt', 'figcaption',
  'figure', 'footer', 'form', 'header', 'hr', 'li', 'main', 'nav', 'ol', 'p', 'pre', 'section', 'summary', 'table', 'tbody',
  'td', 'tfoot', 'th', 'thead', 'tr', 'ul', 'label', 'select', 'legend', 'fieldset']);

function contentFacts(root, lines) {
  let buf = '';
  const flush = () => {
    const t = collapse(buf);
    if (t) lines.push(`text: ${t}`);
    buf = '';
  };
  const walk = (n) => {
    if (n.text !== undefined) { buf += n.text; return; }
    if (SKIP.has(n.tag) || furniture(n) || n.tag === 'h1') return;
    if (/^h[2-6]$/.test(n.tag)) {
      flush();
      lines.push(`${n.tag} #${n.a.id ?? ''}: ${collapse(text(n))}`);
      return;
    }
    if ((n.tag === 'div' && hasPrefix(n, 'codeBlockContainer')) || (n.tag === 'div' && hasPrefix(n, 'expressive-code'))) {
      flush();
      lines.push(codeFact(n));
      return;
    }
    if (has(n, 'theme-admonition') || has(n, 'starlight-aside')) {
      flush();
      const head = find(n, (k) => hasPrefix(k, 'admonitionHeading') || has(k, 'starlight-aside__title'));
      lines.push(`admonition: ${collapse(head ? text(head) : '').toLowerCase()}`);
      const body = find(n, (k) => hasPrefix(k, 'admonitionContent') || has(k, 'starlight-aside__content'));
      if (body) walk(body);
      flush();
      lines.push('end admonition');
      return;
    }
    if (has(n, 'tabs-container') || n.tag === 'starlight-tabs') {
      flush();
      const tabs = findAll(n, (k) => k.a.role === 'tab');
      const labels = tabs.map((t) => collapse(text(t)));
      const sel = tabs.find((t) => t.a['aria-selected'] === 'true');
      lines.push(`tabs: ${labels.join(' | ')} (first selected: ${sel ? collapse(text(sel)) : '-'})`);
      for (const p of findAll(n, (k) => k.a.role === 'tabpanel')) {
        lines.push('panel');
        walk(p);
        flush();
      }
      lines.push('end tabs');
      return;
    }
    if (n.tag === 'iframe') {
      flush();
      lines.push(`embed: ${n.a.src ?? ''}${n.a.title ? ` "${collapse(n.a.title)}"` : ''}`);
      return;
    }
    const block = BLOCK.has(n.tag);
    if (block) flush();
    if (n.tag === 'a' && n.a.href !== undefined) {
      const label = collapse(text(n));
      for (const k of n.kids) walk(k);
      lines.push(`link: ${label} -> ${target(n.a.href)}`);
      return;
    }
    for (const k of n.kids) walk(k);
    if (block) flush();
  };
  walk(root);
  flush();
}

function sidebarFacts(doc, lines) {
  const docs = find(doc, (k) => k.tag === 'nav' && has(k, 'menu'));
  if (docs) {
    const list = (ul, depth) => {
      for (const li of ul.kids.filter((k) => k.tag === 'li')) {
        if (has(li, 'theme-doc-sidebar-item-category')) {
          const label = find(li, (k) => k.tag === 'a' && has(k, 'menu__link'));
          const closed = has(li, 'menu__list-item--collapsed');
          lines.push(`sidebar ${depth} group: ${collapse(label ? text(label) : '')} (${closed ? 'closed' : 'open'})`);
          const sub = li.kids.find((k) => k.tag === 'ul');
          if (!closed && sub) list(sub, depth + 1);
        } else {
          const a = find(li, (k) => k.tag === 'a');
          if (a) lines.push(`sidebar ${depth} link: ${collapse(text(a))} -> ${target(a.a.href ?? '')}`);
        }
      }
    };
    const ul = find(docs, (k) => k.tag === 'ul' && has(k, 'menu__list'));
    if (ul) list(ul, 0);
    return;
  }
  const blog = find(doc, (k) => k.tag === 'nav' && k.a['aria-label'] === 'Blog recent posts navigation');
  if (blog) {
    const title = find(blog, (k) => hasPrefix(k, 'sidebarItemTitle'));
    lines.push(`sidebar 0 group: ${collapse(title ? text(title) : '')} (open)`);
    for (const a of findAll(blog, (k) => k.tag === 'a')) lines.push(`sidebar 1 link: ${collapse(text(a))} -> ${target(a.a.href ?? '')}`);
    return;
  }
  const nav = find(doc, (k) => k.tag === 'nav' && has(k, 'sidebar'));
  const top = nav && find(nav, (k) => k.tag === 'ul' && has(k, 'top-level'));
  if (!top) return;
  const list = (ul, depth) => {
    for (const li of ul.kids.filter((k) => k.tag === 'li')) {
      const det = li.kids.find((k) => k.tag === 'details');
      if (det) {
        const sum = det.kids.find((k) => k.tag === 'summary');
        const label = sum && (find(sum, (k) => has(k, 'group-label')) ?? sum);
        const open = det.a.open !== undefined;
        lines.push(`sidebar ${depth} group: ${collapse(label ? text(label) : '')} (${open ? 'open' : 'closed'})`);
        const sub = det.kids.find((k) => k.tag === 'ul');
        if (open && sub) list(sub, depth + 1);
      } else {
        const a = find(li, (k) => k.tag === 'a');
        if (a) lines.push(`sidebar ${depth} link: ${collapse(text(a))} -> ${target(a.a.href ?? '')}`);
      }
    }
  };
  list(top, 0);
}

/** The facts of one HTML document, one per line. */
export function facts(html) {
  const doc = parse(html);
  const lines = [];
  const t = find(doc, (k) => k.tag === 'title');
  lines.push(`document title: ${t ? collapse(text({ tag: 'x', kids: t.kids })) : ''}`);
  const root =
    find(doc, (k) => has(k, 'theme-doc-markdown')) ??
    (find(doc, (k) => has(k, 'main-wrapper')) ? find(doc, (k) => k.tag === 'main') ?? find(doc, (k) => has(k, 'main-wrapper')) : null) ??
    find(doc, (k) => k.tag === 'main') ?? doc;
  const h1 = find(root, (k) => k.tag === 'h1');
  lines.push(`title: ${h1 ? collapse(text(h1)) : ''}`);
  contentFacts(root, lines);
  sidebarFacts(doc, lines);
  return lines.join('\n');
}

const feedHtml = (html) => `[post facts]\n${facts(html)}\n[end post facts]`;

export function xml(value) {
  value = value.replace(/(<content:encoded>|<content type="html">)<!\[CDATA\[([\s\S]*?)\]\]>/g, (m, tag, html) => `${tag}${feedHtml(html)}`);
  const set = value.match(/^([\s\S]*?<urlset\b[^>]*>)([\s\S]*)(<\/urlset>[\s\S]*)$/);
  if (!set) return value;
  const urls = set[2].match(/<url>[\s\S]*?<\/url>/g) ?? [];
  return `${set[1]}${[...urls].sort().join('')}${set[3]}`;
}

export function normaliseBody(value) {
  if (typeof value !== 'string') return value;
  const head = value.slice(0, 400).trimStart().toLowerCase();
  if (head.startsWith('<!doctype html') || head.startsWith('<html')) return facts(value);
  if (head.startsWith('<?xml') || head.startsWith('<rss') || head.startsWith('<feed') || head.startsWith('<urlset') || head.startsWith('<opensearch'))
    return xml(value);
  if (head.startsWith('{') && value.includes('"https://jsonfeed.org/version/')) {
    try {
      const feed = JSON.parse(value);
      for (const item of feed.items ?? []) if (typeof item.content_html === 'string') item.content_html = feedHtml(item.content_html);
      return JSON.stringify(feed, null, 4);
    } catch {
      return value;
    }
  }
  if (/[\u0000\ufffd]/.test(value)) return `media: sha256 ${createHash('sha256').update(value).digest('hex')}, ${value.length} characters`;
  return value;
}

// A JSON body arrives parsed (kind json): the JSON Feed's post HTML is reduced like the text form above (amendment 1).
export function normaliseJson(value) {
  if (!value || typeof value !== 'object' || !String(value.version ?? '').startsWith('https://jsonfeed.org/version/')) return value;
  return { ...value, items: (value.items ?? []).map((i) => (typeof i.content_html === 'string' ? { ...i, content_html: feedHtml(i.content_html) } : i)) };
}

function handle(req) {
  switch (req.op) {
    case 'handshake':
      if (!req.params?.protocols?.includes(PROTOCOL)) return fail(req.id, 'unsupported-protocol', `this adapter speaks ${PROTOCOL}`);
      return ok(req.id, { protocol: PROTOCOL, kind: 'normaliser', name: NAME, version: VERSION, capabilities: ['normalise'] });
    case 'normalise': {
      const items = req.params?.items;
      if (!Array.isArray(items)) return fail(req.id, 'invalid-input', 'params.items must be a list');
      return ok(req.id, { items: items.map((item) => ({ value: item.kind === 'text' ? normaliseBody(item.value) : normaliseJson(item.value) })) });
    }
    default:
      return fail(req.id, 'unsupported-op', `unknown operation "${req.op}"`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (process.argv[2] === '--file') {
    // node page-facts.mjs --file <page.html>: print the facts of one file (to read what the proof compares)
    const fs = await import('node:fs');
    process.stdout.write(`${normaliseBody(fs.readFileSync(process.argv[3], 'utf8'))}\n`);
  } else {
    readline.createInterface({ input: process.stdin }).on('line', (line) => {
      if (!line.trim()) return;
      let req;
      try {
        req = JSON.parse(line);
      } catch {
        return void process.stdout.write(`${JSON.stringify(fail(0, 'invalid-request', 'not JSON'))}\n`);
      }
      if (!Number.isInteger(req.id) || typeof req.op !== 'string')
        return void process.stdout.write(`${JSON.stringify(fail(0, 'invalid-request', 'needs id and op'))}\n`);
      process.stdout.write(`${JSON.stringify(handle(req))}\n`);
    });
  }
}
