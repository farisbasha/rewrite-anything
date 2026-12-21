import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import ngWhitespace from './vite/ng-whitespace.js';

// The AngularJS element names that stay in the DOM (rule comp.01, check.04): every component's host element and
// <ng-transclude>. They are drawn as plain elements, never resolved as Vue components.
const ANGULARJS_ELEMENTS = new Set([
  'app-header',
  'app-footer',
  'list-errors',
  'follow-btn',
  'favorite-btn',
  'article-meta',
  'article-preview',
  'article-list',
  'list-pagination',
  'article-actions',
  'comment',
  'ng-transclude',
]);

export default defineConfig({
  base: './',
  plugins: [
    ngWhitespace(),
    vue({
      template: {
        compilerOptions: {
          whitespace: 'preserve',
          comments: true,
          isCustomElement: (tag) => ANGULARJS_ELEMENTS.has(tag),
        },
      },
    }),
  ],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
