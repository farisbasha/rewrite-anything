// main.ts + app.config.ts. Pinia first, then the app initializer (provideAppInitializer: the stored token is checked with
// GET /user) is awaited, and only then does the router make its first navigation and the app mount (http.06, check.07).
// The mount node is the Angular host element <app-root> (check.04).
import { createPinia } from 'pinia';
import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import { useUserStore } from './stores/user';

async function bootstrap() {
  const app = createApp(App);
  app.use(createPinia());
  await useUserStore().init();
  app.use(router);
  await router.isReady().catch(() => {});
  app.mount('app-root');
}

void bootstrap();
