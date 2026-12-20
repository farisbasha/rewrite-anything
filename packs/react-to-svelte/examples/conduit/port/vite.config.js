import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// SvelteKit 3 reads its configuration from the plugin; svelte.config.js is no longer used.
export default defineConfig({
  plugins: [
    sveltekit({
      // The original is a HashRouter app: its addresses are /#/login, /#/article/<slug> (routing.01).
      router: { type: 'hash' },
      // One index.html for every address, as the original's Vite build has.
      adapter: adapter({ fallback: 'index.html' }),
    }),
  ],
});
