---
when: phase=port|fix, mode=web, area=navigation|routing
level: should
check: review
evidence: https://router.vuejs.org/guide/advanced/navigation-guards.html
---
# Routing, resolves and redirects

ui-router 0.4 states to Vue Router routes. Written before the port from the pinned sample ([app.config.js](https://github.com/gothinkster/angularjs-realworld-example-app/blob/08755ca543e13cb26bc7086d0596ad58567a6f78/src/js/config/app.config.js),
[user.service.js](https://github.com/gothinkster/angularjs-realworld-example-app/blob/08755ca543e13cb26bc7086d0596ad58567a6f78/src/js/services/user.service.js), [editor.config.js](https://github.com/gothinkster/angularjs-realworld-example-app/blob/08755ca543e13cb26bc7086d0596ad58567a6f78/src/js/editor/editor.config.js),
[profile.config.js](https://github.com/gothinkster/angularjs-realworld-example-app/blob/08755ca543e13cb26bc7086d0596ad58567a6f78/src/js/profile/profile.config.js), [header.html](https://github.com/gothinkster/angularjs-realworld-example-app/blob/08755ca543e13cb26bc7086d0596ad58567a6f78/src/js/layout/header.html)), the Vue Router guide
(https://router.vuejs.org/guide/advanced/navigation-guards.html: "`false`: cancel the current navigation", a returned route location
redirects; https://router.vuejs.org/guide/essentials/history-mode.html, `createWebHashHistory`) and the ui-router 0.4 docs of
`resolve` (https://github.com/angular-ui/ui-router/wiki: "the router will wait for them all to be resolved ... before the
controller is instantiated").

| id | AngularJS (ui-router 0.4) | Vue | Why |
|---|---|---|---|
| routing.01 | hash addresses `#/login` (AngularJS 1.5, no `html5Mode`) | `createWebHashHistory()` | It writes `#/login`, the same addresses; 1.6+ would have been `#!/`. |
| routing.02 | abstract state `app` with `templateUrl: 'layout/app-view.html'` holding header, `<div ui-view>` and footer | `App.vue` draws header, the outlet and footer | The abstract parent has no address of its own. |
| routing.03 | the abstract state's `resolve: { auth: User.verifyAuth() }` | a global `router.beforeEach` that awaits `verifyAuth()` (once; it returns at once when the user is known) | A child state is entered only after the user is loaded from the stored token. A port that mounts first sees no user on a reload (defect `app-resolve-not-awaited`). |
| routing.04 | `resolve: { auth: User.ensureAuthIs(true) }`; on failure `$state.go('app.home')` | `beforeEnter: async () => (await verifyAuth()) || '/'` | The visitor lands on the home page, not on a sign-in page. |
| routing.05 | `ensureAuthIs(false)` on `app.login` and `app.register` | `beforeEnter: async () => !(await verifyAuth()) || '/'` | A signed-in visitor at `/#/login` lands on the home page. |
| routing.06 | the editor's `resolve: { article }`: `Articles.get(slug)` when there is a slug, `$state.go('app.home')` when the author is someone else or the request fails | `beforeEnter` (and `beforeRouteUpdate` if the slug can change in place) that loads the article and puts it in `to.meta` or a store, the page reads it in setup | The form is drawn prefilled, as the controller got the resolved article (defect `editor-slug-ignored`). |
| routing.07 | the article's and the profile's `resolve`: the page's data before the controller | the same awaited guard | Fetching in `onMounted` draws the page first (defect `resolve-to-mounted`, which the settled screen cannot show). |
| routing.08 | `url: '/editor/:slug'`, entered by `ui-sref="app.editor"` as `#/editor/` | `path: '/editor/:slug([^/]*)'` with the router's `strict: true, sensitive: true` | `/#/editor/` must match with an empty slug, and `/#/editor` must not: ui-router 0.4.3 URLs are strict and case-sensitive (`urlMatcherFactory.js:592`), so the original sends `/#/editor` home (PORT-LOG entry 8). |
| routing.09 | `url: '/@:username'` (a parameter inside a segment) | `path: '/@:username'` with child `''` and `favorites` | Vue Router supports a static prefix in a segment; keep the final addresses. |
| routing.10 | `$urlRouterProvider.otherwise('/')` | `{ path: '/:pathMatch(.*)*', redirect: '/' }` | Without it an unknown address draws an empty outlet (defect `otherwise-missing`). |
| routing.11 | `ui-sref="app.profile.main({ username: name })"` | `<RouterLink :to="'/@' + name">` or a plain `<a :href="'#/@' + name">` | Both render an `<a href="#/...">`. |
| routing.12 | `ui-sref-active="active"` | a computed class: active when the current route is that state **or one of its children**, whatever the parameters the link did not set | ui-router 0.4's `ui-sref-active` uses `$state.includes`, so `ui-sref="app.editor"` stays active at `#/editor/some-slug`; Vue Router's own `router-link-active` compares params, has other class names and adds `aria-current` (check.06). When the state is not included, `ui-sref-active` also removes a static `active` class of the template (`stateDirectives.js` `update()`): "My Articles" (`class="nav-link active"`) is not active on the favourites tab, so compute the class from the state only (PORT-LOG entry 9). |
| routing.13 | `$state.go('app.register')` | `router.push('/register')`; for a `$state.go` to the state already shown, `router.push({ path, force: true })` | ui-router 0.4.3 still writes the state's URL when nothing changes (`state.js` `shouldSkipReload` then `$urlRouter.push`): `ensureAuthIs(false)` on `#/login` while the home page is shown puts the address back to `#/`. A plain push answers "duplicated" and leaves `#/login` (PORT-LOG entry 7). |
| routing.14 | the same controller on two states (`AuthCtrl` on login and register) | the same component, keyed by the route record (`<component :is="Component" :key="route.matched[0]?.path" />`) | Vue reuses an instance when only the record changes; ui-router makes a new controller ([angular-to-vue routing.04](../../angular-to-vue/mappings/routing.md)). |
| routing.15 | page title on `$stateChangeSuccess` (`title` of the state, a space, U+2014, a space and the app name) | `router.afterEach` sets `document.title` from `meta.title` | Not compared by the proof; port it anyway. |
