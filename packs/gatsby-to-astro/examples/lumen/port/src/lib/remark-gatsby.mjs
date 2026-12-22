// What lumen's gatsby-transformer-remark plugins did to the markdown, as one remark plugin for Astro's own markdown pipeline
// (pack rules pages.10, images.05). Astro already runs smartypants (gatsby-remark-smartypants) and optimises relative images
// (gatsby-remark-images); this adds the three behaviours it does not have:
// - an image written `/image.jpg` is the file next to the markdown, as gatsby-remark-images resolves it (path.join(dir, url));
// - gatsby-remark-autolink-headers: an id, `position:relative;` and an anchor link before the heading's text;
// - gatsby-remark-external-links: an absolute link opens a new tab with `rel="nofollow noopener noreferrer"`.
// Prism, responsive iframes and copy-linked-files have nothing to do in this content and are not ported (PORT-LOG.md).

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

const isAbsoluteUrl = (url) => /^[a-z][a-z\d+.-]*:/i.test(url) || url.startsWith('//');

export function remarkGatsby() {
  return (tree) => {
    walk(tree, 'image', (node) => {
      if (node.url.startsWith('/') && !node.url.startsWith('//')) node.url = `.${node.url}`;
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
