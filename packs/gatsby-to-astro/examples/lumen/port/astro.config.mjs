// lumen as a static Astro site. Gatsby 5 wrote every page as <path>/index.html and its links end in a slash: keep
// `build.format: 'directory'` (the default) and write the slash in every link (pack rule pages.03). The SCSS modules of the
// original are kept: their `@use "src/assets/styles/..."` lines resolve from the project root, and their class names are read
// in camelCase as gatsby-plugin-sass exported them (plugins.05).
import path from 'node:path';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import config from './content/config.json' with { type: 'json' };
import { remarkGatsby } from './src/lib/remark-gatsby.mjs';

const root = path.dirname(new URL(import.meta.url).pathname);

export default defineConfig({
  site: config.url,
  trailingSlash: 'always',
  build: { format: 'directory' },
  // gatsby-plugin-sitemap's default serialize writes `changefreq: daily` and `priority: 0.7` on every entry (pack rule plugins.01)
  integrations: [
    react(),
    sitemap({ filter: (page) => !/\/404\/?$/.test(new URL(page).pathname), changefreq: 'daily', priority: 0.7 }),
  ],
  markdown: { remarkPlugins: [remarkGatsby] },
  vite: {
    resolve: { alias: { '@': path.join(root, 'src') } },
    css: {
      modules: { localsConvention: 'camelCaseOnly' },
      preprocessorOptions: { scss: { loadPaths: [root] } },
    },
  },
});
