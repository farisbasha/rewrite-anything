export default defineNuxtConfig({
  modules: ['nuxt-auth-utils'],
  routeRules: {
    '/': { prerender: true },
    '/admin/**': { ssr: false },
  },
  hooks: {
    'pages:extend'(pages) {
      pages.push({ name: 'generated', path: '/generated', file: '~/pages/about.vue' });
    },
  },
});
