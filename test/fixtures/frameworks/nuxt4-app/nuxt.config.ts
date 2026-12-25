export default defineNuxtConfig({
  ssr: false,
  extends: ['github:acme/base-layer'],
  vite: { ssr: { noExternal: ['some-lib'] } },
  routeRules: {
    '/docs/**': { prerender: true, headers: { 'cache-control': 's-maxage=60' } },
    '/docs/internal': { ssr: true },
    ...extraRules,
    '/:lang/**': { prerender: true },
    '/docs/**/raw': { ssr: true },
  },
});
