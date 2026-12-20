import { ev } from '../lib.js';
import type { Detector } from '../types.js';

// A script tag or module import of a front-end library or framework: such a page belongs to that library's detector.
const LIBRARY =
  /<script[^>]+src=["'][^"']*\b(jquery|angular|vue|react|react-dom|preact|backbone|ember|knockout|alpine(?:js)?|svelte|htmx|lit)(?:[-.@/][^"']*)?\.js["']/i;

/**
 * A hand-written website: an `index.html` document at the folder's root, more page files there and in a `pages/` folder,
 * stylesheets and scripts, with no package manifest and no front-end library loaded by a script tag. Its subfolders are part of
 * the site. A fallback: any other detector of the folder wins.
 */
export const html: Detector = {
  id: 'html',
  title: 'HTML, CSS and JavaScript',
  language: 'JavaScript',
  frameworkId: 'html',
  kind: 'web-app',
  fallback: true,
  manifests: ['index.html', '*.html'],
  detect(v) {
    if (v.exists('package.json') || v.exists('bower.json') || v.exists('composer.json')) return undefined;
    const at = (dir: string) =>
      v
        .list(dir)
        .filter((e) => !e.dir && /\.html?$/i.test(e.name))
        .map((e) => (dir === '.' ? e.name : `${dir}/${e.name}`));
    // a whole document at the root: templates of other stacks (SvelteKit's app.html, WordPress block templates) are not one
    const index = ['index.html', 'index.htm'].find((f) => /<!doctype html/i.test(v.text(f) ?? ''));
    if (!index) return undefined;
    const root = [
      index,
      ...at('.')
        .filter((f) => f !== index)
        .sort(),
    ];
    const pages = [...root, ...(v.exists('pages') ? at('pages').sort() : [])];
    if (pages.some((f) => LIBRARY.test(v.text(f) ?? ''))) return undefined;
    const scripts = pages.filter((f) => /<script\b/i.test(v.text(f) ?? ''));
    return {
      language: 'JavaScript',
      kind: 'web-app',
      platforms: ['web'],
      entrypoints: root.slice(0, 1),
      routes: { source: 'files', files: pages.slice(0, 20) },
      features: scripts.length ? ['page-scripts'] : [],
      confidence: pages.length > 1 ? 0.7 : 0.6,
      evidence: [
        ev(root[0], `${pages.length} HTML page file(s), no package manifest`),
        ...(scripts.length ? [ev(scripts[0], 'plain script tags, no front-end library')] : []),
      ],
      // the page folder and the asset folders belong to this site: not stacks of their own
      owns: v
        .list('.')
        .filter((e) => e.dir)
        .map((e) => e.name),
    };
  },
};
