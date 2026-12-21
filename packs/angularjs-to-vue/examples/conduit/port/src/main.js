// app.js: the module, its config and run blocks, and the bootstrap.
//   - index.html's <div ui-view> is the element the app view is drawn into (rule check.04): App.vue is mounted there and draws
//     nothing until the first transition has succeeded, as ui-view fills itself on $stateChangeSuccess;
//   - the router plays the ui-router states (app.config.js + every *.config.js) with their resolves (router/index.js);
//   - Pinia holds the User service's `current` (stores/user.js);
//   - the ng-model and ui-sref directives the templates use (lib/ngModel.js, lib/sref.js) are registered once, as the
//     original's directives are global to the module.
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import { createAppRouter } from './router/index.js';
import { vNgModel } from './lib/ngModel.js';
import { vSref } from './lib/sref.js';
import { vEmptyHref } from './lib/emptyHref.js';

const pinia = createPinia();
const router = createAppRouter(pinia);

const app = createApp(App);
app.use(pinia);
app.use(router);
app.directive('ng-model', vNgModel);
app.directive('sref', vSref);
app.directive('empty-href', vEmptyHref);

const host = document.querySelector('body > div[ui-view]');
app.mount(host);
// Vue marks its container with data-v-app; the original's element has no such attribute.
host.removeAttribute('data-v-app');
