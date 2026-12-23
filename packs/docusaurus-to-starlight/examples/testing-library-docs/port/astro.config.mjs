// @ts-check
import fs from 'node:fs';
import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';

// the two Docusaurus sidebars (docs, recipes), written by scripts/convert.mjs from sidebars.js (mappings/sidebar.md)
const sidebars = JSON.parse(fs.readFileSync(new URL('./src/generated/sidebars.json', import.meta.url), 'utf8'));

export default defineConfig({
  site: 'https://testing-library.com',
  // addresses.04: Docusaurus 2 writes and links addresses without a trailing slash
  trailingSlash: 'never',
  // text.01: Astro turns straight quotes, `--` and `...` into typographic ones by default (smartypants); MDX 1 in Docusaurus 2
  // keeps the text as written
  markdown: { smartypants: false },
  integrations: [
    starlight({
      title: 'Testing Library',
      description: 'Simple and complete testing utilities that encourage good testing practices',
      favicon: '/img/octopus-32x32.png',
      logo: { src: './src/assets/octopus-64x64.png', alt: 'An octopus representing the DOM Testing Library Logo' },
      customCss: ['./src/styles/custom.css'],
      // theme.04: the stylesheets and scripts of docusaurus.config.js, loaded on every page as there
      head: [
        {
          tag: 'link',
          attrs: {
            rel: 'stylesheet',
            href: 'https://fonts.googleapis.com/css?family=IBM+Plex+Mono:500,700|Source+Code+Pro:500,700|Source+Sans+Pro:400,400i,700',
          },
        },
      ],
      sidebar: sidebars,
      // sidebar.01: one sidebar per page, as Docusaurus shows the sidebar the page belongs to
      routeMiddleware: './src/route-data.ts',
      lastUpdated: true,
      credits: false,
      components: {
        // theme.01: Docusaurus switches light and dark with one button
        ThemeSelect: './src/components/ThemeToggle.astro',
        // pages.04: "Last updated on <date> by <author>"
        LastUpdated: './src/components/LastUpdated.astro',
        // nav.01: the navbar links Docs, Examples, Help, Blog
        SocialIcons: './src/components/NavLinks.astro',
        // nav.02: the site footer's links
        Footer: './src/components/Footer.astro',
      },
    }),
  ],
});
