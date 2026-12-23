// The files lumen's Gatsby plugins wrote next to the pages, at the same addresses with the same bytes, so no old link breaks
// (pack rules images.10 to images.13):
//   gatsby-remark-images        every local markdown image: /static/<md5>/<digest>/image.jpg and .webp at each width, and the
//                               HTML it put in place of the image (remark-gatsby.mjs writes it)
//   gatsby-plugin-image         the avatar (`gatsbyImageData(formats: [AUTO, WEBP, AVIF])`): /static/<md5>/<digest>/logo.*
//   gatsby-source-filesystem    `publicURL` of a frontmatter file (the social image): /static/<md5>/<name>.<ext>
//   gatsby-plugin-manifest      /manifest.webmanifest, /favicon-32x32.png and /icons/icon-<n>x<n>.png
// One Astro integration: before the build it makes the files (src/lib/gatsby/images.mjs, sharp 0.32.6 as the original's
// lockfile has it) and hands their addresses to the pages as `virtual:gatsby-assets` and to the remark plugin; after the build
// it copies the files into the output. Astro's own image service is not used, so only one sharp is ever loaded.
import fs from 'node:fs';
import path from 'node:path';
import { fileNode, fluid, imageData, manifestIcons, publicURL } from '../src/lib/gatsby/images.mjs';

// lumen's gatsby-config.ts
const REMARK_IMAGES = { maxWidth: 960, withWebp: true };
const MANIFEST = {
  theme_color: 'hsl(31, 92%, 62%)',
  background_color: 'hsl(0, 0%, 100%)',
  icon: 'content/logo.png',
  display: 'standalone',
  start_url: '/',
};
// gatsby-plugin-manifest 5.14 common.js: defaultIcons and the favicon it always writes
const ICON_SIZES = [48, 72, 96, 144, 192, 256, 384, 512];
const SUPPORTED = new Set(['jpeg', 'jpg', 'png', 'webp', 'tif', 'tiff', 'avif']); // gatsby-remark-images supportedExtensions
const VIRTUAL = 'virtual:gatsby-assets';

function walk(dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
    .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
}

const isRelative = (url) => !/^[a-z][a-z\d+.-]*:/i.test(url) && !url.startsWith('//');

/** Every local image a markdown file names (`![alt](url "title")`); the remark plugin fails the build on one it was not given. */
function markdownImages(file) {
  const out = [];
  for (const m of fs.readFileSync(file, 'utf8').matchAll(/!\[[^\]]*\]\(\s*<?([^\s)>]+)>?/g)) {
    const url = m[1].split('?')[0];
    if (isRelative(m[1]) && SUPPORTED.has(path.extname(url).slice(1).toLowerCase())) out.push(url);
  }
  return out;
}

/** The value of a top-level frontmatter key, as written (lumen's values are plain scalars). */
function frontmatter(file, key) {
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(fs.readFileSync(file, 'utf8'))?.[1] ?? '';
  const v = new RegExp(`^${key}:[ \\t]*(.+)$`, 'm').exec(fm)?.[1]?.trim();
  return v?.replace(/^(['"])(.*)\1$/, '$2');
}

async function build(root) {
  const contentDir = path.join(root, 'content');
  const outDir = path.join(root, '.gatsby', 'public');
  fs.rmSync(path.join(root, '.gatsby'), { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  const config = JSON.parse(fs.readFileSync(path.join(contentDir, 'config.json'), 'utf8'));
  const rel = (f) => path.relative(root, f).split(path.sep).join('/');
  const files = walk(contentDir);

  // gatsby-remark-images: the image file is path.join(<folder of the markdown>, url), so `/image.jpg` is the file next to it
  const markdown = {};
  const publicURLs = {};
  for (const md of files.filter((f) => f.endsWith('.md'))) {
    for (const url of markdownImages(md)) {
      const abs = path.join(path.dirname(md), decodeURI(url));
      if (markdown[rel(abs)]) continue;
      const file = fileNode(abs);
      markdown[rel(abs)] = {
        fluid: await fluid(file, REMARK_IMAGES, outDir),
        webp: await fluid(file, { ...REMARK_IMAGES, toFormat: 'WEBP' }, outDir),
      };
    }
    // a frontmatter value naming a file next to the markdown is a File node; the templates read its publicURL
    const social = frontmatter(md, 'socialImage');
    const abs = social && path.join(path.dirname(md), social);
    if (abs && fs.existsSync(abs)) publicURLs[rel(abs)] = publicURL(fileNode(abs), outDir);
  }

  // gatsby-plugin-image: the avatar is the first image file whose absolute path includes `author.photo` (useStaticQuery in
  // lumen's src/components/image/image.tsx)
  const photo = files.filter((f) => /\.(png|jpe?g|webp|tiff?|avif)$/i.test(f)).find((f) => f.includes(config.author.photo));
  const avatar = photo ? await imageData(fileNode(photo), ['auto', 'webp', 'avif'], outDir) : null;

  // gatsby-plugin-manifest
  const iconFile = path.join(root, MANIFEST.icon);
  const iconDigest = fileNode(iconFile).digest;
  const icons = ICON_SIZES.map((s) => ({ src: `icons/icon-${s}x${s}.png`, sizes: `${s}x${s}`, type: 'image/png' }));
  await manifestIcons(iconFile, outDir, [...icons, { src: 'favicon-32x32.png', sizes: '32x32', type: 'image/png' }]);
  const manifest = {
    name: config.title,
    short_name: config.title,
    theme_color: MANIFEST.theme_color,
    background_color: MANIFEST.background_color,
    display: MANIFEST.display,
    start_url: MANIFEST.start_url,
    icons: icons.map((i) => ({ ...i, src: `${i.src}?v=${iconDigest}` })),
  };
  fs.writeFileSync(path.join(outDir, 'manifest.webmanifest'), JSON.stringify(manifest));

  return { root, outDir, data: { markdown, publicURLs, avatar, iconDigest, iconSizes: ICON_SIZES, themeColor: MANIFEST.theme_color } };
}

/**
 * The integration, and `remarkOptions` for remark-gatsby.mjs in `markdown.remarkPlugins`: filled in before the markdown is read.
 * (A remark plugin added by updateConfig() here was not applied to the content collections by Astro 7.5, PORT-LOG.md.)
 */
export function gatsbyAssets() {
  let made;
  const remarkOptions = { images: {}, root: '' };
  return {
    remarkOptions,
    name: 'gatsby-assets',
    hooks: {
      'astro:config:setup': async ({ config, updateConfig }) => {
        made = await build(path.resolve(new URL(config.root).pathname));
        const json = JSON.stringify(made.data);
        Object.assign(remarkOptions, { images: made.data.markdown, root: made.root });
        updateConfig({
          vite: {
            plugins: [
              {
                name: 'gatsby-assets',
                resolveId: (id) => (id === VIRTUAL ? `\0${VIRTUAL}` : undefined),
                load: (id) => (id === `\0${VIRTUAL}` ? `export default ${json};` : undefined),
              },
            ],
          },
        });
      },
      'astro:build:done': ({ dir }) => {
        fs.cpSync(made.outDir, path.resolve(new URL(dir).pathname), { recursive: true });
      },
    },
  };
}
