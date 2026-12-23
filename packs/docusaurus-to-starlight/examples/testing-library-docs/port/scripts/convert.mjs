#!/usr/bin/env node
// Moves the content of the Docusaurus 2 site (docs/, blog/, static/, sidebars.js) into this Starlight site, keeping every
// address. Usage: ORIGINAL=<checkout of testing-library-docs with its git history> node scripts/convert.mjs
//
// What it writes (all git-ignored, rebuilt on every build):
//   src/content/docs/docs/**    one .md (or .mdx when the page uses tabs) per doc, `slug` = the Docusaurus address
//   src/content/blog/*.md       the blog posts, with their date address
//   src/generated/sidebars.json the two Docusaurus sidebars as Starlight sidebar groups
//   src/generated/docs.json     id -> address and title, for the pages that link to docs
//   public/                     static/ as it is
// The rules it follows are the pack's mappings (packs/docusaurus-to-starlight/mappings/), each named where it applies.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import toYarn from 'npm-to-yarn';
import YAML from 'yaml';

const here = path.resolve(import.meta.dirname, '..');
const original = path.resolve(process.env.ORIGINAL ?? path.join(here, 'original'));
const docsRoot = path.join(original, 'docs');
const EDIT_BASE = 'https://github.com/testing-library/testing-library-docs/edit/main/';

const rm = (p) => fs.rmSync(p, { recursive: true, force: true });
const write = (p, s) => {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, s);
};
const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });

function splitFrontMatter(text) {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  if (!m) return { data: {}, body: text };
  return { data: YAML.parse(m[1]) ?? {}, body: text.slice(m[0].length) };
}

// git log of a file at the pin: the "Last updated on ... by ..." line (mappings/pages.md, pages.04)
function lastUpdate(rel) {
  try {
    const out = execFileSync('git', ['-C', original, 'log', '-1', '--format=%ct|%an', '--', rel], { encoding: 'utf8' }).trim();
    if (!out) return undefined;
    const [ct, author] = out.split('|');
    return { date: new Date(Number(ct) * 1000), author };
  } catch {
    return undefined;
  }
}

// ---------------------------------------------------------------- docs: ids and addresses (mappings/addresses.md)
const docFiles = walk(docsRoot).filter((f) => /\.mdx?$/.test(f) && !path.basename(f).startsWith('_'));
const docs = new Map(); // unversioned id -> doc
const byFile = new Map(); // absolute file -> doc
for (const file of docFiles) {
  const rel = path.relative(docsRoot, file).split(path.sep).join('/');
  const { data, body } = splitFrontMatter(fs.readFileSync(file, 'utf8'));
  const dir = path.posix.dirname(rel) === '.' ? '' : path.posix.dirname(rel);
  // addresses.01: the id front matter replaces the file name; the folder stays
  const base = data.id ?? path.posix.basename(rel).replace(/\.mdx?$/, '');
  const id = dir ? `${dir}/${base}` : base;
  // addresses.02: a `slug` front matter starting with / is taken from the docs root; addresses.03: case is kept
  let url;
  if (typeof data.slug === 'string') url = data.slug.startsWith('/') ? `/docs${data.slug === '/' ? '' : data.slug}` : `/docs/${dir ? `${dir}/` : ''}${data.slug}`;
  else url = `/docs/${id}`;
  const firstHeading = /^#\s+(.+)$/m.exec(body)?.[1];
  const doc = { file, rel, id, url, data, body, title: data.title ?? firstHeading ?? base };
  docs.set(id, doc);
  byFile.set(path.resolve(file), doc);
}

// links.01-.03: links to .md/.mdx files become the target's address, as @docusaurus/utils 2.0.1 replaceMarkdownLinks
// (lib/markdownLinks.js, MIT, Copyright (c) Facebook, Inc. and its affiliates) does it, on every line outside code fences:
// `./x.mdx` and `../x.mdx` from the file's folder only; `/x.mdx` from the docs root, then the site root; any other from the docs
// root, then the site root, then the file's folder. The file part ends at `.md`/`.mdx`: in `api-debugging.mdx/#prettydom` the
// rest (`/#prettydom`) stays after the address.
const MD_LINK = /(?:\]\(|\]:\s*)(?!https?:\/\/|@site\/)(?<filename>[^'")\]\s>]+\.mdx?)/g;
function replaceMarkdownLinks(doc, line) {
  return line.replace(MD_LINK, (whole, mdLink) => {
    const sources = [];
    if (!mdLink.startsWith('./') && !mdLink.startsWith('../')) sources.push(docsRoot, original);
    if (!mdLink.startsWith('/')) sources.push(path.dirname(doc.file));
    const hit = sources.map((b) => byFile.get(path.join(b, decodeURIComponent(mdLink)))).find(Boolean);
    return hit ? whole.replace(mdLink, hit.url === '/docs' ? '/docs/' : hit.url) : whole;
  });
}
// links.04: Docusaurus renders Markdown links with its <Link>, which resolves a relative address against the page's address
// (react-router), so the page sends an absolute one; the converter writes the same, so the link does not depend on how the
// page's own address is written (with or without a trailing slash).
function absolute(doc, t) {
  if (/^([a-z][a-z0-9+.-]*:|\/|#|\{)/i.test(t)) return t;
  const u = new URL(t, `http://site${doc.url === '/docs' ? '/docs/' : doc.url}`);
  return u.pathname + u.search + u.hash;
}
function replaceRelativeLinks(doc, line) {
  return line
    .replace(/\]\(([^)\s]+)\)/g, (m, t) => `](${absolute(doc, t)})`)
    .replace(/^(\s*\[[^\]]+\]:\s*)(\S+)/, (m, pre, t) => pre + absolute(doc, t));
}

// ---------------------------------------------------------------- body conversion
const ADMONITION = {
  // admonitions.01: Starlight has note, tip, caution, danger; the label a reader sees is kept
  note: ['note', undefined],
  tip: ['tip', undefined],
  info: ['note', 'info'],
  caution: ['caution', undefined],
  danger: ['danger', undefined],
  // admonitions.03: the legacy aliases of @docusaurus/theme-classic 2.0.1 (theme/Admonition): `warning` is drawn as danger,
  // `important` as info, `success` as tip, `secondary` as note, with that type's label
  warning: ['danger', undefined],
  important: ['note', 'info'],
  success: ['tip', undefined],
  secondary: ['note', undefined],
};

/** Calls fn on each line outside fenced code; fenced code lines are passed through. */
function mapProse(text, fn) {
  const lines = text.split('\n');
  let fence = null;
  return lines
    .map((line) => {
      const f = /^\s*(`{3,}|~{3,})/.exec(line);
      if (fence) {
        if (f && f[1][0] === fence[0] && f[1].length >= fence.length && line.trim() === f[1]) fence = null;
        return line;
      }
      if (f) {
        fence = f[1];
        return line;
      }
      return fn(line);
    })
    .join('\n');
}

// JSX style objects on raw HTML (style={{marginLeft: 36}}) become CSS text for a Markdown page (html.01)
function jsxStyle(text) {
  return text.replace(/style=\{\{([\s\S]*?)\}\}/g, (_, body) => {
    const css = body
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => {
        const [k, ...v] = p.split(':');
        let val = v.join(':').trim().replace(/^['"]|['"]$/g, '');
        if (/^-?\d+(\.\d+)?$/.test(val) && val !== '0') val += 'px';
        return `${k.trim().replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}: ${val}`;
      });
    return `style="${css.join('; ')}"`;
  });
}

// tabs.01-.03: Docusaurus <Tabs values defaultValue groupId> + <TabItem value> become Starlight <Tabs syncKey> + <TabItem label>
function convertTabs(text) {
  const stack = [];
  return text
    .replace(/<Tabs\b([\s\S]*?)>/g, (_, attrs) => {
      const values = /values=\{(\[[\s\S]*?\])\s*\}/.exec(attrs);
      const list = values ? Function(`return ${values[1]}`)() : [];
      const def = /defaultValue=["']([^"']+)["']/.exec(attrs)?.[1];
      const group = /groupId=["']([^"']+)["']/.exec(attrs)?.[1];
      stack.push({ list, def });
      // tabs.02: Starlight selects the first tab; Docusaurus selects defaultValue. Here every defaultValue is the first value.
      if (def && list.length && list[0].value !== def) console.warn(`tabs: defaultValue ${def} is not the first tab`);
      return `<Tabs${group ? ` syncKey="${group}"` : ''}>`;
    })
    .replace(/<TabItem\b([^>]*)>/g, (_, attrs) => {
      const value = /value=["']([^"']+)["']/.exec(attrs)?.[1];
      const own = /label=["']([^"']+)["']/.exec(attrs)?.[1];
      const cur = stack[stack.length - 1];
      const label = own ?? cur?.list.find((v) => v.value === value)?.label ?? value;
      return `<TabItem label="${label}">`;
    });
}

// npm2yarn.01: a ```bash npm2yarn block becomes npm and Yarn tabs, the Yarn command written by npm-to-yarn (the library the
// Docusaurus plugin uses), tabs synced across the site as the plugin's `sync: true` does
function convertNpm2yarn(text) {
  return text.replace(/^([ \t]*)```(\w*)\s+npm2yarn[^\n]*\n([\s\S]*?)\n\1```/gm, (_, ind, lang, code) => {
    const yarn = toYarn(code, 'yarn');
    const block = (c) => `${ind}\`\`\`${lang}\n${c}\n${ind}\`\`\``;
    return [
      `${ind}<Tabs syncKey="npm2yarn">`,
      `${ind}<TabItem label="npm">`,
      '',
      block(code),
      '',
      `${ind}</TabItem>`,
      `${ind}<TabItem label="Yarn">`,
      '',
      block(yarn),
      '',
      `${ind}</TabItem>`,
      `${ind}</Tabs>`,
    ].join('\n');
  });
}

function convertBody(doc, asMdx) {
  let text = doc.body;
  text = text.replace(/^import\s+(Tabs|TabItem)\s+from\s+'@theme\/(Tabs|TabItem)';?\n/gm, '');
  if (asMdx) text = convertTabs(text);
  text = convertNpm2yarn(text);
  text = jsxStyle(text);
  text = mapProse(text, (line) => {
    // admonitions.02: `:::type Title` becomes `:::type[Title]`
    const a = /^(\s*):::(\w+)\s*(.*)$/.exec(line);
    if (a && ADMONITION[a[2]]) {
      const [type, label] = ADMONITION[a[2]];
      const title = a[3].trim() || label;
      return `${a[1]}:::${type}${title ? `[${title}]` : ''}`;
    }
    let out = replaceRelativeLinks(doc, replaceMarkdownLinks(doc, line));
    if (asMdx) {
      // mdx.01: MDX 1 read HTML comments and bare braces in prose; MDX 3 does not
      if (!/^\s*<\/?[A-Za-z!]/.test(out))
        out = out.replace(/(`[^`]*`)|([{}])/g, (m, code, brace) => (code ? code : `\\${brace}`));
      out = out.replace(/<!--([\s\S]*?)-->/g, '{/*$1*/}');
    }
    return out;
  });
  if (asMdx) text = text.replace(/<!--([\s\S]*?)-->/g, '{/*$1*/}');
  if (asMdx) text = `import { Tabs, TabItem } from '@astrojs/starlight/components';\n\n${text}`;
  return text;
}

// ---------------------------------------------------------------- write the docs
const out = path.join(here, 'src/content/docs/docs');
rm(out);
const index = {};
for (const doc of docs.values()) {
  const asMdx = /<Tabs\b|```\w*\s+npm2yarn/.test(doc.body);
  const body = convertBody(doc, asMdx);
  const lu = lastUpdate(`docs/${doc.rel}`);
  const data = {
    title: doc.title,
    // addresses.03: the slug is written out so Starlight does not lower-case it
    slug: doc.url.slice(1),
    ...(doc.data.description ? { description: doc.data.description } : {}),
    editUrl: `${EDIT_BASE}docs/${doc.rel}`,
    ...(lu ? { lastUpdated: lu.date.toISOString(), lastUpdatedAuthor: lu.author } : {}),
  };
  // pages.02: a doc whose body starts with its own # heading keeps it and does not get a second title
  const target = path.join(out, doc.rel.replace(/\.mdx?$/, asMdx ? '.mdx' : '.md'));
  write(target, `---\n${YAML.stringify(data)}---\n\n${body}`);
  index[doc.id] = { url: doc.url, title: doc.title, label: doc.data.sidebar_label ?? doc.title };
}

// ---------------------------------------------------------------- sidebars (mappings/sidebar.md)
const require = createRequire(import.meta.url);
const sidebars = require(path.join(original, 'sidebars.js'));
function item(it) {
  if (typeof it === 'string') {
    const d = index[it];
    if (!d) throw new Error(`sidebar: no doc ${it}`);
    return { label: d.label, link: d.url };
  }
  if (it.type === 'doc') return { ...item(it.id), ...(it.label ? { label: it.label } : {}) };
  if (it.type === 'link') return { label: it.label, link: it.href };
  if (it.type === 'category')
    // sidebar.02: Docusaurus 2 categories start collapsed unless `collapsed: false`
    return { label: it.label, collapsed: it.collapsed !== false, items: it.items.map(item) };
  // sidebar.03: the shorthand { Label: [ids] } is a collapsed category
  const [[label, items]] = Object.entries(it);
  return { label, collapsed: true, items: items.map(item) };
}
const groups = Object.entries(sidebars).map(([name, items]) => ({
  label: name,
  items: (Array.isArray(items) ? items : Object.entries(items).map(([k, v]) => ({ [k]: v }))).map(item),
}));
write(path.join(here, 'src/generated/sidebars.json'), `${JSON.stringify(groups, null, 2)}\n`);
write(path.join(here, 'src/generated/docs.json'), `${JSON.stringify(index, null, 2)}\n`);

// pages.03: the users list of docusaurus.config.js (customFields.users), read as data (the config itself requires Docusaurus
// packages, so it is not run)
const config = fs.readFileSync(path.join(original, 'docusaurus.config.js'), 'utf8');
const usersSrc = /users:\s*(\[[\s\S]*?\n\s{4}\]),/.exec(config);
const users = usersSrc ? Function(`return ${usersSrc[1]}`)() : [];
write(path.join(here, 'src/generated/site.json'), `${JSON.stringify({ users }, null, 2)}\n`);

// ---------------------------------------------------------------- blog (mappings/blog.md)
const blogOut = path.join(here, 'src/content/blog');
rm(blogOut);
for (const file of walk(path.join(original, 'blog')).filter((f) => /\.mdx?$/.test(f))) {
  const name = path.basename(file).replace(/\.mdx?$/, '');
  const m = /^(\d{4})-(\d{2})-(\d{2})-(.+)$/.exec(name);
  if (!m) continue;
  const { data, body } = splitFrontMatter(fs.readFileSync(file, 'utf8'));
  const post = {
    title: data.title,
    // blog.01: the address is /blog/YYYY/MM/DD/<rest of the file name>
    url: `/blog/${m[1]}/${m[2]}/${m[3]}/${data.slug ?? m[4]}`,
    date: `${m[1]}-${m[2]}-${m[3]}T00:00:00.000Z`,
    description: data.description,
    author: data.author,
    authorURL: data.authorURL,
    authorImageURL: data.authorImageURL,
    authorTitle: data.authorTitle,
  };
  const clean = Object.fromEntries(Object.entries(post).filter(([, v]) => v !== undefined));
  write(path.join(blogOut, `${name}.md`), `---\n${YAML.stringify(clean)}---\n\n${jsxStyle(body)}`);
}

// ---------------------------------------------------------------- static files and the logo
const pub = path.join(here, 'public');
rm(pub);
fs.cpSync(path.join(original, 'static'), pub, { recursive: true });
fs.mkdirSync(path.join(here, 'src/assets'), { recursive: true });
fs.copyFileSync(path.join(original, 'static/img/octopus-64x64.png'), path.join(here, 'src/assets/octopus-64x64.png'));
console.log(`converted ${docs.size} docs, ${fs.readdirSync(blogOut).length} posts, ${groups.length} sidebars`);
