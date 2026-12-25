export default defineNuxtConfig({
  srcDir: 'src/',
  pages: false,
  ssr: process.env.NUXT_SSR !== 'false',
});
