import { resolve } from 'node:path';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

// The original is five pages, each its own HTML file: the port keeps them as pages (dom.17), each with its own entry.
// `whitespace: 'preserve'`: the templates keep the original's line breaks between inline elements, which the browser draws as one
// space; the default 'condense' removes them and the navigation links would touch (dom.03).
const page = (name: string) => resolve(import.meta.dirname, `${name}.html`);
export default defineConfig({
  base: '',
  plugins: [vue({ template: { compilerOptions: { whitespace: 'preserve' } } })],
  build: {
    rollupOptions: {
      input: {
        index: page('index'),
        single: page('single'),
        signin: page('signin'),
        signup: page('signup'),
        dashboard: page('dashboard'),
      },
    },
  },
});
