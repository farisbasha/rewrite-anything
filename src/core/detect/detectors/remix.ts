import type { Detector } from '../types.js';
import { found, jsDep, jsMatch } from './js-common.js';

/**
 * Remix 1 and 2: a `@remix-run/*` package in package.json (`@remix-run/react`, `@remix-run/node`, `@remix-run/dev`...).
 * Routes are the files of `app/routes/`, read by the framework's file convention (or a `routes` function in the config).
 * The feature `remix-vite` means the Vite plugin of `@remix-run/dev` builds it; `remix-classic` means the older compiler
 * (`remix.config.js`, `remix build`). It supersedes the React (web) detector, so a Remix application is offered the packs
 * that start from Remix (`remix-to-react-router7`) first. React Router 7 framework mode (`@react-router/dev`, no
 * `@remix-run/*` package) stays with the React (web) detector.
 */
export const remix: Detector = {
  id: 'remix',
  title: 'Remix',
  language: 'TypeScript',
  frameworkId: 'remix',
  kind: 'web-app',
  supersedes: ['react-web'],
  manifests: ['package.json'],
  detect(v) {
    const viteConfig = ['vite.config.ts', 'vite.config.js', 'vite.config.mjs'].find((f) => v.exists(f));
    const vite = !!viteConfig && /@remix-run\/dev/.test(v.text(viteConfig) ?? '');
    const classic =
      !vite && ['remix.config.js', 'remix.config.mjs', 'remix.config.cjs'].some((f) => v.exists(f));
    const routes = v.isDir('app/routes');
    return jsMatch(v, {
      deps: [
        '@remix-run/react',
        '@remix-run/node',
        '@remix-run/serve',
        '@remix-run/dev',
        '@remix-run/cloudflare',
        '@remix-run/deno',
      ],
      kind: 'web-app',
      platforms: ['web', 'server'],
      entrypoints: [
        'app/root.tsx',
        'app/root.jsx',
        'app/entry.server.tsx',
        'app/entry.server.jsx',
        'app/entry.client.tsx',
        'app/entry.client.jsx',
      ],
      routes: { source: routes ? 'files' : 'none', files: routes ? ['app/routes'] : [] },
      commands: vite
        ? { build: 'npx remix vite:build', run: 'npx remix-serve ./build/server/index.js' }
        : { build: 'npx remix build', run: 'npx remix-serve ./build/index.js' },
      portFiles: viteConfig ? [viteConfig] : [],
      defaultPort: 3000,
      features: [
        ...(vite ? ['remix-vite'] : classic ? ['remix-classic'] : []),
        ...(jsDep(v, '@remix-run/serve') ? ['remix-serve'] : []),
        ...(jsDep(v, '@remix-run/express', 'express') ? ['express'] : []),
      ],
      extra: [
        ...found(v, 'Remix config', 'remix.config.js', 'remix.config.mjs', 'remix.config.cjs'),
        ...(vite && viteConfig ? found(v, 'Vite config with the Remix plugin', viteConfig) : []),
      ],
    });
  },
};
