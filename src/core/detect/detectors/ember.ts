import type { Detector } from '../types.js';
import { found, jsDep, jsMatch } from './js-common.js';

/**
 * Ember.js applications built with Ember CLI: `ember-source` (or the old `ember-cli` with an `ember-cli-build.js`) in
 * package.json. An addon (the `ember-addon` keyword without an `app/router.js`) is a library, not an application. Ember Data,
 * Embroider, FastBoot and TypeScript are features. The router map is `app/router.js`.
 */
export const ember: Detector = {
  id: 'ember',
  title: 'Ember.js',
  language: 'JavaScript',
  frameworkId: 'ember',
  kind: 'web-app',
  supersedes: ['node'],
  manifests: ['package.json', 'ember-cli-build.js', 'app/router.js'],
  detect(v) {
    const hasSource = jsDep(v, 'ember-source');
    const hasCli = jsDep(v, 'ember-cli') && v.exists('ember-cli-build.js');
    if (!hasSource && !hasCli) return undefined;
    const keywords = v.pkg()?.json.keywords;
    const isAddon = Array.isArray(keywords) && keywords.includes('ember-addon') && !v.exists('app/router.js');
    if (isAddon) return undefined;
    const features = [
      ...(jsDep(v, 'ember-data', '@ember-data/store', '@warp-drive/core') ? ['ember-data'] : []),
      ...(jsDep(v, '@embroider/core', '@embroider/vite') ? ['embroider'] : []),
      ...(jsDep(v, 'ember-cli-fastboot', 'prember') ? ['fastboot'] : []),
      ...(jsDep(v, 'ember-cli-typescript', '@glint/core') || v.exists('tsconfig.json') ? ['typescript'] : []),
    ];
    return jsMatch(v, {
      deps: hasSource ? ['ember-source'] : ['ember-cli'],
      kind: 'web-app',
      platforms: ['web'],
      entrypoints: ['app/app.js', 'app/app.ts', 'app/router.js', 'app/router.ts'],
      routes: { source: 'files', files: ['app/router.js', 'app/router.ts'].filter((f) => v.exists(f)) },
      defaultPort: 4200,
      features,
      extra: found(v, 'Ember CLI build file', 'ember-cli-build.js', 'ember-cli-build.mjs', '.ember-cli'),
      owns: ['app', 'config', 'public', 'tests'].filter((d) => v.exists(d)),
    });
  },
};
