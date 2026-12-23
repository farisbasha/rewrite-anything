// What lumen's gatsby-transformer-remark plugins did to the markdown, as one remark plugin for Astro's own markdown pipeline
// (pack rules pages.10, images.05, images.10). Astro already runs smartypants (gatsby-remark-smartypants); this adds:
// - gatsby-remark-images: a local image becomes the HTML gatsby-remark-images 7.14 wrote in its place (the wrapper, the blurred
//   placeholder, a <picture> with the WebP and JPEG widths, the link to the full-size file), with the addresses of the files
//   integrations/gatsby-assets.mjs made; an image written `/image.jpg` is the file next to the markdown (path.join(dir, url));
// - gatsby-remark-autolink-headers: an id, `position:relative;` and an anchor link before the heading's text;
// - gatsby-remark-external-links: an absolute link opens a new tab with `rel="nofollow noopener noreferrer"`.
// Prism, responsive iframes and copy-linked-files have nothing to do in this content and are not ported (PORT-LOG.md).

import path from 'node:path';

const ANCHOR_ICON =
  '<svg aria-hidden="true" focusable="false" height="16" version="1.1" viewBox="0 0 16 16" width="16"><path fill-rule="evenodd" d="M4 9h1v1H4c-1.5 0-3-1.69-3-3.5S2.55 3 4 3h4c1.45 0 3 1.69 3 3.5 0 1.41-.91 2.72-2 3.25V8.59c.58-.45 1-1.27 1-2.09C10 5.22 8.98 4 8 4H4c-.98 0-2 1.22-2 2.5S3 9 4 9zm9-3h-1v1h1c1 0 2 1.22 2 2.5S13.98 12 13 12H9c-.98 0-2-1.22-2-2.5 0-.83.42-1.64 1-2.09V6.25c-1.09.53-2 1.84-2 3.25C6 11.31 7.55 13 9 13h4c1.45 0 3-1.69 3-3.5S14.5 6 13 6z"></path></svg>';

function walk(node, type, fn) {
  if (node.type === type) fn(node);
  for (const child of node.children ?? []) walk(child, type, fn);
}

const text = (node) => (node.value ?? '') + (node.children ?? []).map(text).join('');

// github-slugger 1.x as gatsby-remark-autolink-headers uses it: lower case, punctuation removed, spaces to dashes, repeats numbered
function slugger() {
  const seen = new Map();
  return (value) => {
    const base = value
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '')
      .replace(/ /g, '-');
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return n ? `${base}-${n}` : base;
  };
}

// lodash escape, as gatsby-remark-images escapes alt and title
const escape = (v) =>
  v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** gatsby-remark-images 7.14 index.js (generateImagesAndUpdateNode, options of lumen: linkImagesToOriginal, no captions). */
function remarkImageHtml(node, url, { fluid: r, webp }) {
  const name = url.split('/').pop().replace(/\.[^/.]+$/, '');
  const alt = escape(node.alt ? node.alt : name.replace(/[^A-Z0-9]/gi, ' '));
  const title = node.title ? escape(node.title) : '';
  const style = '\n      width: 100%;\n      height: 100%;\n      margin: 0;\n      vertical-align: middle;\n      position: absolute;\n      top: 0;\n      left: 0;'.replace(/\s*(\S+:)\s*/g, '$1');
  const sources = `
            <source
              srcset="${webp.srcSet}"
              sizes="${webp.sizes}"
              type="${webp.srcSetType}"
            />
          `.trim();
  const imageTag = `
        <picture>
          ${sources}
          <source
            srcset="${r.srcSet}"
            sizes="${r.sizes}"
            type="${r.srcSetType}"
          />
          <img
            class="gatsby-resp-image-image"
            src="${r.src}"
            alt="${alt}"
            title="${title}"
            loading="lazy"
            decoding="async"
            style="${style}"
          />
        </picture>
      `.trim();
  const ratio = `${(1 / r.aspectRatio) * 100}%`;
  const bg = ` background-image: url('${r.base64}'); background-size: cover;`;
  let html = `
  <span
    class="gatsby-resp-image-background-image"
    style="padding-bottom: ${ratio}; position: relative; bottom: 0; left: 0;${bg} display: block;"
  ></span>
  ${imageTag}
  `.trim();
  html = `
  <a
    class="gatsby-resp-image-link"
    href="${r.originalImg}"
    style="display: block"
    target="_blank"
    rel="noopener"
  >
    ${html}
  </a>
    `.trim();
  return `
    <span
      class="gatsby-resp-image-wrapper"
      style="position: relative; display: block; margin-left: auto; margin-right: auto; max-width: ${r.presentationWidth}px; "
    >
      ${html}
    </span>
    `.trim();
}

const RAW = 'gatsby-raw:';

/** Puts back the HTML remarkGatsby wrapped in a comment: for the page (Markdown.astro) and the feed (rss.xml.ts). */
export const restoreGatsbyHtml = (html) =>
  html.replace(/<!--gatsby-raw:([A-Za-z0-9+/=]*)-->/g, (_, b64) => Buffer.from(b64, 'base64').toString('utf8'));

const isAbsoluteUrl = (url) => /^[a-z][a-z\d+.-]*:/i.test(url) || url.startsWith('//');

export function remarkGatsby({ images = {}, root = process.cwd() } = {}) {
  return (tree, file) => {
    walk(tree, 'image', (node) => {
      if (isAbsoluteUrl(node.url) || typeof file.path !== 'string') return;
      const url = node.url.split('?')[0];
      const key = path.relative(root, path.join(path.dirname(file.path), decodeURI(url))).split(path.sep).join('/');
      const made = images[key];
      if (!made) {
        if (/\.(jpe?g|png|webp|tiff?|avif)$/i.test(url)) throw new Error(`gatsby-assets made no files for ${key} (${file.path})`);
        return;
      }
      // Astro parses all raw HTML of the markdown again as its last step (rehype-raw in @astrojs/markdown-remark) and writes it
      // back without gatsby-remark-images' line breaks and indentation, which the feed carries byte for byte; so the HTML
      // travels in a comment, which that step keeps as written, and restoreGatsbyHtml() puts it back (pack rule images.10).
      node.type = 'html';
      node.value = `<!--${RAW}${Buffer.from(remarkImageHtml(node, url, made)).toString('base64')}-->`;
      delete node.url;
      delete node.alt;
      delete node.title;
    });
    const slug = slugger();
    walk(tree, 'heading', (node) => {
      const id = slug(text(node));
      node.data ??= {};
      node.data.hProperties = { ...node.data.hProperties, id, style: 'position:relative;' };
      node.children.unshift({
        type: 'link',
        url: `#${id}`,
        title: null,
        children: [],
        data: {
          hProperties: { 'aria-label': `${id.split('-').join(' ')} permalink`, className: ['anchor', 'before'] },
          hChildren: [{ type: 'raw', value: ANCHOR_ICON }],
        },
      });
    });
    walk(tree, 'link', (node) => {
      if (isAbsoluteUrl(node.url)) {
        node.data ??= {};
        node.data.hProperties = { ...node.data.hProperties, target: '_blank', rel: 'nofollow noopener noreferrer' };
      }
    });
  };
}
