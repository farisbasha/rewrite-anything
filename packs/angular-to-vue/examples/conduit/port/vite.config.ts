import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

// The Angular host elements (<app-article-list>, <app-favorite-button class="pull-xs-right">) are part of the layout: every
// component's root is its Angular selector, rendered as a plain custom element, and <router-outlet> stays in front of each
// routed page as in Angular (check.04). Asset URLs stay as written (`assets/conduit-logo.svg`, resolved against <base href="/">):
// without transformAssetUrls: false the Vue compiler turns them into module imports (check.08).
export default defineConfig({
  plugins: [
    vue({
      template: {
        transformAssetUrls: false,
        compilerOptions: { isCustomElement: (tag) => tag.startsWith('app-') || tag === 'router-outlet' },
      },
    }),
  ],
});
