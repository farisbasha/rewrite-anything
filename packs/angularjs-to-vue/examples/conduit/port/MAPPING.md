# MAPPING: original file -> port file(s)

Original: gothinkster/angularjs-realworld-example-app at 08755ca543e13cb26bc7086d0596ad58567a6f78 (AngularJS 1.5.11,
angular-ui-router 0.4.3, marked 0.3.19 per `conduit/package-lock.original.json`). Port: Vue 3.5 (`<script setup>`),
Vue Router 5 (hash history), Pinia 4, Vite 8, marked 18. Rule ids are those of `rules/angularjs-to-vue` unless prefixed.

## Bootstrap, build and page shell

| Original | Port | How | Rules |
|---|---|---|---|
| `src/index.html` | `index.html` | Same `<head>` links in the same order (Ionicons, Google Fonts, `main.css`; the original's `//demo.productionready.io/main.css` is the local copy of `conduit/assets/main.css`); AngularJS's injected `.ng-hide` / `ng-cloak` `<style>` written first in `<head>`, as angular.js prepends it; `<title>` filled by the router; body keeps `<div ui-view>` (plus the `uiView` comment ui-view leaves before it), which is the Vue mount point. | check.03, check.04, check.10 |
| `src/js/app.js` | `src/main.js` | Module + config + run + `angular.bootstrap` -> `createApp(App)`, Pinia, the router, the two global directives (`v-ng-model`, `v-sref`), mounted on `body > div[ui-view]`; the `data-v-app` attribute Vue adds is removed. | routing.02 |
| `gulpfile.js` (browserify + babel + templatecache) | `vite.config.js`, `vite/ng-whitespace.js`, `scripts/copy-assets.mjs`, `package.json` | Vite + `@vitejs/plugin-vue` with `whitespace: 'preserve'`, `comments: true`, `isCustomElement` for every AngularJS host tag; a pre-transform keeps every whitespace-only text node as the templatecache string had it (PORT-NOTES 1); `main.css` copied into `public/` with a sha256 check. | check.01, check.02, check.04, check.10 |
| `src/js/config/app.templates.js` (generated) | the `<template>` blocks of the `.vue` files | Each template copied from its `.html` file and changed only in syntax. | per-unit.02 |
| `package.json` | `package.json`, `package-lock.json` | Dependencies: vue, vue-router, pinia, marked; dev: vite, @vitejs/plugin-vue. No AngularJS package. | done-when.05 |

## Config

| Original | Port | How | Rules |
|---|---|---|---|
| `config/app.constants.js` | `src/config.js` | `api` = `VITE_API_HOST` (default `http://127.0.0.1:18095`) + `/api`; `jwtKey`, `appName` unchanged. | http.02 |
| `config/app.config.js` (abstract `app` state with `resolve.auth = User.verifyAuth()`, `otherwise('/')`, interceptor registration) | `src/router/index.js` (`appState`, the global `beforeEach`, the catch-all route), `src/App.vue` (the `app` state's view) | The abstract state has no record; its resolve is run by the global guard on the first transition (and on a reload transition), concurrently with the child state's resolves, as ui-router 0.4.3 runs them. `otherwise('/')` -> `{ path: '/:pathMatch(.*)*', redirect: '/' }`. Hash history, case-sensitive, strict (ui-router 0.4 defaults). | routing.01, routing.02, routing.03, routing.10 |
| `config/app.run.js` (`setPageTitle` on `$stateChangeSuccess`) | `src/lib/pageTitle.js` + `router.afterEach` in `src/router/index.js` | Title of the leaf state + ` — Conduit`; controllers that set their own title call `setPageTitle` in setup (after `afterEach`, as the controller runs after the `$stateChangeSuccess` listener of `$rootScope`). Not set for a transition ui-router skips (same state, same params). | routing.15 |
| `config/auth.interceptor.js` | `src/services/http.js` | One `http()` over `fetch`: `$http`'s response object `{ data, status }`, rejects outside 2xx; `Authorization: Token <jwt>` when the URL starts with the API address and a token is stored; on 401 the token is removed and the page reloaded, then the rejection goes on; `Accept` header always, `Content-Type: application/json;charset=utf-8` only with a body; `params` serialised as `$httpParamSerializer` (keys sorted, null/undefined skipped); `angular.toJson` for bodies. | http.01 to http.04 |

## Layout

| Original | Port | How | Rules |
|---|---|---|---|
| `layout/app-view.html` | `src/App.vue` | Header, inner `<div ui-view>` holding a keyed `<RouterView>`, footer; drawn only once the first transition has succeeded; keys change exactly when ui-router would create a view again (`route.meta.$views`). | routing.02, routing.14, check.04 |
| `layout/header.component.js` + `header.html` | `src/layout/AppHeader.vue` (root `<app-header>`) | `$watch('User.current')` -> the Pinia store read in the template; `ui-sref` hrefs computed as `$state.href` does at link time (`src/router/state.js` `stateHref`), the profile link's href follows its params; `ui-sref-active` -> `active` class from `$state.includes` (`stateIncludes`), no `aria-current`; `show-authed` -> inline `display`. | comp.01, comp.09, comp.10, routing.11, routing.12, check.05, check.06 |
| `layout/footer.component.js` + `footer.html` | `src/layout/AppFooter.vue` (root `<app-footer>`) | `lowercase` and `date:'yyyy'` -> `src/lib/filters.js`. | comp.13, comp.19, comp.23 |
| `layout/index.js` | (imports in `App.vue`) | Module registration -> imports. | comp.01 |

## Components

| Original | Port | How | Rules |
|---|---|---|---|
| `components/index.js` | imports + `vite.config.js` `isCustomElement` list | Each `.component()` -> an SFC whose root is the original host element. | comp.01, check.04 |
| `components/list-errors.component.js` + `list-errors.html` | `src/components/ListErrors.vue` (root `<list-errors>`) | `ng-show` -> `ng-hide` class; `ng-repeat="(field, errors) in obj"` -> `v-for` over the object (API key order). | comp.16, comp.17, forms.09 |
| `components/show-authed.directive.js` | `src/lib/showAuthed.js` (`useShowAuthed`) + `:style` on each element that has `show-authed` (the attribute is kept) | `element.css({display: 'inherit' / 'none'})` -> the same inline style, reactive on the store. | comp.09, check.05 |
| `components/buttons/follow-btn.component.js` + `.html` | `src/components/buttons/FollowBtn.vue` (root `<follow-btn>`) | `user: '='` mutated in place (`following`); signed out -> `$state.go('app.register')` (`go()`). | comp.03, routing.13 |
| `components/buttons/favorite-btn.component.js` + `.html` | `src/components/buttons/FavoriteBtn.vue` (root `<favorite-btn>`) | `article: '='` mutated in place; `transclude` -> `<ng-transclude><slot /></ng-transclude>`; signed out -> register. | comp.03, comp.07, routing.13 |
| `components/article-helpers/article-meta.component.js` + `.html` | `src/components/article-helpers/ArticleMeta.vue` (root `<article-meta>`) | `ng-bind` -> interpolation with nothing else inside; `date:'longDate'`; transclusion. | comp.07, comp.13, comp.19, comp.21 |
| `components/article-helpers/article-preview.component.js` + `.html` | `src/components/article-helpers/ArticlePreview.vue` (root `<article-preview>`) | The transcluded count is wrapped in `<span class="ng-scope">` as AngularJS 1.5 does. | comp.08, comp.15 |
| `components/article-helpers/article-list.component.js` + `.html` | `src/components/article-helpers/ArticleList.vue` (root `<article-list>`) | `$on('setListTo')` -> the owner assigns a new `listConfig`, the list watches the prop (immediate); `$on('setPageTo')` -> the pagination's `setPageTo` event; the config object is the owner's and is written to as the original does (`currentPage`, `totalPages`). | comp.11, comp.12, comp.17 |
| `components/article-helpers/list-pagination.component.js` + `.html` | `src/components/article-helpers/ListPagination.vue` (root `<list-pagination>`) | `$scope.$emit('setPageTo', n)` -> `emit('setPageTo', n)`; `<a href="">` click cancelled. | comp.11, forms.08 |

## States (controllers + templates + resolves)

| Original | Port | How | Rules |
|---|---|---|---|
| `home/home.config.js`, `home.controller.js`, `home.html`, `home/index.js` | route `/` in `src/router/index.js`; `src/home/HomePage.vue` | `listConfig` from `User.current` read once; `changeList` -> new `listConfig` (the `$broadcast('setListTo')` receiver is `<article-list>`); `<a href="" ng-click>` -> `@click.prevent`; tags fetched in setup (the original's controller fetches, no resolve). | comp.02, comp.12, comp.17, forms.08 |
| `auth/auth.config.js`, `auth.controller.js`, `auth.html`, `auth/index.js` | routes `/login`, `/register` (resolve `ensureAuthIs(false)`); `src/auth/AuthPage.vue` | One component for two states, a new instance per state (view key); `title` and `authType` from the state; `ng-model` -> `v-ng-model` (`src/lib/ngModel.js`: trimming, e-mail check, object created on first write); `ng-submit` -> `@submit.prevent`; `ng-disabled` on the fieldset. | routing.05, routing.14, forms.01 to forms.06 |
| `settings/settings.config.js`, `settings.controller.js`, `settings.html`, `settings/index.js` | route `/settings` (resolve `ensureAuthIs(true)`); `src/settings/SettingsPage.vue` | Form prefilled from `User.current`; `logout` = `User.logout` ($state reload of the current state). | routing.04, forms.01 to forms.06 |
| `editor/editor.config.js`, `editor.controller.js`, `editor.html`, `editor/index.js` | route `/editor/:slug([^/]*)` (resolves `auth` + `article`, run together); `src/editor/EditorPage.vue` | The resolved article (or `null`) read from the transition (`route.meta.$locals`); author check -> `$state.go('app.home')`; `ng-keyup` Enter -> `@keyup` with the same test; `<form>` without `ng-submit` -> `@submit.prevent` (the `form` directive prevents a form without `action`); `type="button"` kept. | routing.04, routing.06, routing.08, forms.07, forms.10 |
| `article/article.config.js` | route `/article/:slug([^/]*)` (resolve `article`, failure -> home) | | routing.07 |
| `article/article.controller.js` + `article.html` | `src/article/ArticlePage.vue` | Resolved article made reactive (shared by both `<article-actions>`); title set from the article; body through `src/lib/markdown.js` then `v-html`; comments fetched in setup; comment form reset by assigning a new object; `<list-errors from=...>` bug kept. | comp.02, comp.03, comp.22, forms.11, http.05, check.08 |
| `article/article-actions.component.js` + `.html` | `src/article/ArticleActions.vue` (root `<article-actions>`) | `canModify` decided once; delete -> home either way; the favourite button's transcluded text wrapped in `<span class="ng-scope">`. | comp.06, comp.08 |
| `article/comment.component.js` + `comment.html` | `src/article/Comment.vue` (root `<comment>`) | `deleteCb: '&'` -> `deleteCb` event, the parent's `deleteComment(cmt.id, $index)` in the listener. | comp.04 |
| `article/index.js` | imports | | |
| `profile/profile.config.js` (abstract `app.profile` `/@:username` with resolve `profile`, children `main` '' and `favorites`) | route `/@:username([^/]*)` with children `''` and `favorites` in `src/router/index.js` | Parent resolve run only when the parent state is entered (kept between the two children); failure -> home. | routing.07, routing.09 |
| `profile/profile.controller.js` + `profile.html` | `src/profile/ProfilePage.vue` | `isUser` decided once; the original's `console.log(this.profile)` kept; tabs' `ui-sref-active` (the static `active` of "My Articles" removed while not included, as ui-sref-active does); inner `<div ui-view>` with a keyed `<RouterView>`. | routing.12, check.06 |
| `profile/profile-articles.controller.js` + `profile-articles.html` | `src/profile/ProfileArticles.vue` | Filter by author or favourites from the state name; title set; `limit` 5. | comp.02 |
| `profile/index.js` | imports | | |

## Services

| Original | Port | How | Rules |
|---|---|---|---|
| `services/user.service.js` | `src/stores/user.js` (Pinia `useUserStore`) | `current` as state; `attemptAuth`, `update`, `logout`, `verifyAuth`, `ensureAuthIs` as actions with the same requests and redirects. | state.01, http.06, routing.03 to routing.05 |
| `services/jwt.service.js` | `src/services/jwt.js` | Same `localStorage` key and access. | state.02 |
| `services/articles.service.js` | `src/services/articles.js` | Same requests; `get` rejects an empty slug; `save` deletes `slug` and PUTs or POSTs. | state.03 |
| `services/comments.service.js` | `src/services/comments.js` | Same requests. | state.03 |
| `services/profile.service.js` | `src/services/profile.js` | Same requests. | state.03 |
| `services/tags.service.js` | `src/services/tags.js` | Same request. | state.03 |
| `services/index.js` | imports | | |

## Helpers that stand for AngularJS / ui-router behaviour

| Port file | What it stands for |
|---|---|
| `src/router/state.js` | ui-router's state tree for hrefs: `$state.href` (inherit + lossy + `UrlMatcher.format` encoding), `$state.includes`, `$state.go` (with the "same state" case), `$state.go($current, null, {reload: true})`, `ui-sref`'s click hook. |
| `src/lib/sref.js` | the `ui-sref` click hook as a directive (`v-sref`). |
| `src/lib/ngModel.js` | `ng-model` on text, e-mail, password inputs and textareas (`v-ng-model`). |
| `src/lib/filters.js` | `date` (`longDate`, `yyyy`, AngularJS's ISO parsing, local time zone) and `lowercase`. |
| `src/lib/hashKey.js` | `ng-repeat`'s default tracking, as `v-for` keys. |
| `src/lib/markdown.js` | `marked(body, { sanitize: true })` of marked 0.3.19, rebuilt on marked 18. |
| `src/lib/showAuthed.js` | the `show-authed` directive. |
| `src/lib/pageTitle.js` | `$rootScope.setPageTitle`. |
