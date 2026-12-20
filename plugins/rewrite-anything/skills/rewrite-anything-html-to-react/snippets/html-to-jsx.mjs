// Converts the markup of one page file to JSX, parsed as the browser parses it (parse5, layout.08), with relative links and asset
// paths made absolute for the page's folder (route.02, asset.02), attributes renamed for React (layout.02), white space kept where
// HTML renders it (layout.06) and Lucide placeholders turned into <Icon> (asset.03). Behaviour is not converted: add it by hand
// from scripts-to-state.md and forms.md.
// Needs parse5 (`npm i -D parse5`, MIT). Usage:
//   node html-to-jsx.mjs <site-root> <page.html> [css class or tag of the element to print, default main]
import { parse } from 'parse5';
import fs from 'node:fs';
import path from 'node:path';
const RENAME = { class: 'className', for: 'htmlFor', tabindex: 'tabIndex', readonly: 'readOnly', maxlength: 'maxLength', minlength: 'minLength', autocomplete: 'autoComplete', crossorigin: 'crossOrigin', srcset: 'srcSet', novalidate: 'noValidate', 'stroke-width': 'strokeWidth', 'stroke-linecap': 'strokeLinecap', 'stroke-linejoin': 'strokeLinejoin', 'fill-rule': 'fillRule', 'clip-rule': 'clipRule', 'http-equiv': 'httpEquiv', colspan: 'colSpan', rowspan: 'rowSpan', allowfullscreen: 'allowFullScreen', frameborder: 'frameBorder' };
const BOOL = new Set(['disabled', 'required', 'checked', 'selected', 'defer', 'async', 'autofocus', 'hidden', 'multiple', 'readonly', 'novalidate', 'allowfullscreen']);
const VOID = new Set(['img', 'input', 'br', 'hr', 'meta', 'link', 'source', 'area', 'col', 'wbr']);
const INLINE = new Set(['a', 'span', 'button', 'img', 'i', 'input', 'label', 'strong', 'em', 'small', 'select', 'textarea', 'svg', 'b', 'u', 'sup', 'sub', 'code', 'br', 'abbr', 'time', 'mark', 'q', 's', 'cite']);
const q = (s) => JSON.stringify(s);
const camel = (k) => k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
function styleObj(s) {
  const parts = s.split(';').map((x) => x.trim()).filter(Boolean).map((d) => { const i = d.indexOf(':'); const k = d.slice(0, i).trim(); const v = d.slice(i + 1).trim(); return `${k.startsWith('--') ? q(k) : camel(k)}: ${q(v)}`; });
  return `{{ ${parts.join(', ')} }}`;
}
export function resolveHref(href, pageDir) {
  if (/^(https?:|mailto:|tel:|#|\/\/)/.test(href)) return null;
  const u = new URL(href, 'http://x/' + pageDir);
  return decodeURI(u.pathname) + u.search + u.hash;
}
export function attrs(node, pageDir, tag) {
  const out = [];
  for (const { name, value } of node.attrs) {
    let n = RENAME[name] ?? name;
    if (name === 'style') { out.push(`style=${styleObj(value)}`); continue; }
    if ((name === 'src' || (name === 'href' && tag !== 'a') || name === 'action') && !/^(https?:|data:|#)/.test(value)) { const r = resolveHref(value, pageDir); out.push(`${n}=${q(r ? decodeURI(r) : value)}`); continue; }
    if (BOOL.has(name) && value === '') { out.push(n); continue; }
    out.push(`${n}=${q(value)}`);
  }
  return out;
}
function isWs(n) { return n.nodeName === '#text' && /^\s*$/.test(n.value); }
export function toJsx(node, pageDir, ind = '') {
  if (node.nodeName === '#comment') return '';
  if (node.nodeName === '#text') return '';
  const tag = node.tagName;
  if (tag === 'script') return '';
  if (tag === 'i' && node.attrs.some((a) => a.name === 'data-lucide')) {
    const name = node.attrs.find((a) => a.name === 'data-lucide').value;
    const rest = attrs({ attrs: node.attrs.filter((a) => a.name !== 'data-lucide') }, pageDir, 'i');
    return `${ind}<Icon name=${q(name)}${rest.length ? ' ' + rest.join(' ') : ''} />`;
  }
  let open = tag; let at = attrs(node, pageDir, tag);
  if (tag === 'a') {
    const h = node.attrs.find((a) => a.name === 'href');
    const r = h && resolveHref(h.value, pageDir);
    if (r !== null && r !== undefined) { open = 'Link'; at = at.map((a) => a.startsWith('href=') ? `to=${q(r)}` : a); }
  }
  const head = `<${open}${at.length ? ' ' + at.join(' ') : ''}`;
  const kids = node.tagName === 'template' ? node.content.childNodes : node.childNodes;
  if (VOID.has(tag) || !kids.length) return `${ind}${head} />`;
  const parts = [];
  kids.forEach((k, i) => {
    if (k.nodeName === '#comment' || (k.tagName === 'script')) return;
    if (k.nodeName === '#text') {
      if (isWs(k)) {
        const prev = kids.slice(0, i).reverse().find((x) => x.tagName); const next = kids.slice(i + 1).find((x) => x.tagName);
        if ((prev && INLINE.has(prev.tagName)) && (next && INLINE.has(next.tagName))) parts.push(`${ind}  {' '}`);
        else if (prev && next && (INLINE.has(prev.tagName) || INLINE.has(next.tagName)) && kids.some((x) => x.nodeName === '#text' && !isWs(x))) parts.push(`${ind}  {' '}`);
        return;
      }
      const t = k.value.replace(/\s+/g, ' ');
      const prevEl = i > 0; const nextEl = i < kids.length - 1;
      let s = t;
      if (!prevEl) s = s.replace(/^ /, ''); if (!nextEl) s = s.replace(/ $/, '');
      if (/[{}<>]/.test(s) || /^ | $/.test(s)) parts.push(`${ind}  {${q(s)}}`); else parts.push(`${ind}  ${s}`);
      return;
    }
    const j = toJsx(k, pageDir, ind + '  ');
    if (j) parts.push(j);
  });
  if (!parts.length) return `${ind}${head} />`;
  return `${ind}${head}>\n${parts.join('\n')}\n${ind}</${open}>`;
}
export function load(file) {
  const doc = parse(fs.readFileSync(file, 'utf8'));
  const html = doc.childNodes.find((n) => n.nodeName === 'html');
  return { html, head: html.childNodes.find((n) => n.nodeName === 'head'), body: html.childNodes.find((n) => n.nodeName === 'body') };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [root, file, sel = 'main'] = process.argv.slice(2);
  const { body } = load(`${root}/${file}`);
  const dir = file.includes('/') ? file.slice(0, file.lastIndexOf('/') + 1) : '';
  const pick = (n) => n.tagName === sel || (n.attrs || []).some((a) => a.name === 'class' && a.value.split(' ').includes(sel));
  const find = (n) => {
    if (n.tagName && pick(n)) return n;
    for (const k of n.childNodes || []) {
      const r = find(k);
      if (r) return r;
    }
  };
  const el = find(body);
  if (!el) throw new Error(`no ${sel} in ${file}`);
  console.log(toJsx(el, dir));
}
