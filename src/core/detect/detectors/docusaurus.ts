import type { Detector } from '../types.js';
import { found, jsDep, jsMatch } from './js-common.js';

/**
 * Docusaurus 2 and 3 documentation sites: `@docusaurus/core` (or `@docusaurus/preset-classic`) in package.json. Pages come from
 * the docs folder (`docs/`, read through `sidebars.js`), `blog/` and `src/pages/`. Features: `versioned-docs` (a
 * `versions.json`), `i18n` (an `i18n/` folder of translations), `blog`. It supersedes the React (web) detector, so a Docusaurus
 * site is offered the packs that start from Docusaurus (`docusaurus-to-starlight`) first. Docusaurus 1 (the `docusaurus`
 * package, `siteConfig.js`) is a different generator and is not matched.
 */
export const docusaurus: Detector = {
  id: 'docusaurus',
  title: 'Docusaurus',
  language: 'TypeScript',
  frameworkId: 'docusaurus',
  kind: 'web-app',
  supersedes: ['react-web'],
  manifests: ['package.json'],
  detect(v) {
    const pages = ['docs', 'blog', 'src/pages'].filter((d) => v.isDir(d));
    return jsMatch(v, {
      deps: ['@docusaurus/core', '@docusaurus/preset-classic'],
      kind: 'web-app',
      platforms: ['web'],
      entrypoints: [
        'docusaurus.config.js',
        'docusaurus.config.ts',
        'docusaurus.config.mjs',
        'docusaurus.config.cjs',
        'sidebars.js',
        'sidebars.ts',
      ],
      routes: { source: pages.length ? 'files' : 'none', files: pages },
      commands: { build: 'npx docusaurus build', run: 'npx docusaurus serve' },
      defaultPort: 3000,
      features: [
        ...(v.exists('versions.json') ? ['versioned-docs'] : []),
        ...(v.isDir('i18n') ? ['i18n'] : []),
        ...(v.isDir('blog') ? ['blog'] : []),
        ...(jsDep(v, '@docusaurus/theme-search-algolia') ? ['algolia-search'] : []),
      ],
      extra: [
        ...found(
          v,
          'Docusaurus config',
          'docusaurus.config.js',
          'docusaurus.config.ts',
          'docusaurus.config.mjs',
          'docusaurus.config.cjs',
        ),
        ...found(v, 'Docusaurus sidebars', 'sidebars.js', 'sidebars.ts', 'sidebars.json'),
      ],
    });
  },
};
