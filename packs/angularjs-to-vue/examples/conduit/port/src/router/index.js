// The ui-router states of the original (app.config.js and every *.config.js) as Vue Router routes, and ui-router 0.4.3's
// transition: resolves first, then the views (rules routing.01 to routing.15).
//
// Each record's meta holds what the state held: `state` (its name), `title`, `ownParams` and `resolve`. One global guard
// plays $state.transitionTo():
//   - the states kept from the previous path (same state, same own params, parents kept, no reload) keep their views and
//     locals; the others are entered: their resolves run, all at once, the abstract `app` state's `auth` (verifyAuth)
//     included on the first entry, as ui-router invokes every resolve whose dependencies are not resolves of a parent;
//   - a resolve that calls $state.go() supersedes the transition (Vue Router cancels a navigation when a new one starts);
//   - a resolve that rejects ends it ($stateChangeError: the previous state stays);
//   - on success the route carries the resolved values (`meta.$locals`) and one key per view (`meta.$views`), new for every
//     entered state, so a view is created again exactly when ui-view would create it again.
import { createRouter, createWebHashHistory } from 'vue-router';
import { useUserStore } from '../stores/user.js';
import { Articles } from '../services/articles.js';
import { Profile } from '../services/profile.js';
import { AppConstants } from '../config.js';
import { go, setRouter, takeReloadRequest } from './state.js';

import HomePage from '../home/HomePage.vue';
import AuthPage from '../auth/AuthPage.vue';
import SettingsPage from '../settings/SettingsPage.vue';
import EditorPage from '../editor/EditorPage.vue';
import ArticlePage from '../article/ArticlePage.vue';
import ProfilePage from '../profile/ProfilePage.vue';
import ProfileArticles from '../profile/ProfileArticles.vue';

export function createAppRouter(pinia) {
  const user = () => useUserStore(pinia);

  const routes = [
    // home.config.js
    { path: '/', component: HomePage, meta: { state: 'app.home', title: 'Home' } },
    // auth.config.js (rule routing.05, routing.14)
    {
      path: '/login',
      component: AuthPage,
      meta: { state: 'app.login', title: 'Sign in', resolve: { auth: () => user().ensureAuthIs(false) } },
    },
    {
      path: '/register',
      component: AuthPage,
      meta: { state: 'app.register', title: 'Sign up', resolve: { auth: () => user().ensureAuthIs(false) } },
    },
    // settings.config.js (rule routing.04)
    {
      path: '/settings',
      component: SettingsPage,
      meta: { state: 'app.settings', title: 'Settings', resolve: { auth: () => user().ensureAuthIs(true) } },
    },
    // editor.config.js: url '/editor/:slug' (rules routing.06, routing.08). ui-router's default param pattern is [^/]*,
    // so '/editor/' matches with an empty slug and '/editor' does not (strict mode).
    {
      path: '/editor/:slug([^/]*)',
      component: EditorPage,
      meta: {
        state: 'app.editor',
        title: 'Editor',
        ownParams: ['slug'],
        resolve: {
          auth: () => user().ensureAuthIs(true),
          article: ({ params }) => {
            if (params.slug) {
              return Articles.get(params.slug).then(
                (article) => {
                  // the original reads User.current.username here; signed out it throws, and $q logs the TypeError
                  // ($exceptionHandler) and rejects the resolve
                  try {
                    if (user().current.username === article.author.username) {
                      return article;
                    }
                  } catch (e) {
                    console.error(e);
                    throw e;
                  }
                  go('app.home');
                  return undefined;
                },
                () => go('app.home'),
              );
            }
            return null;
          },
        },
      },
    },
    // article.config.js (rule routing.07)
    {
      path: '/article/:slug([^/]*)',
      component: ArticlePage,
      meta: {
        state: 'app.article',
        title: 'Article',
        ownParams: ['slug'],
        resolve: {
          article: ({ params }) =>
            Articles.get(params.slug).then(
              (article) => article,
              () => go('app.home'),
            ),
        },
      },
    },
    // profile.config.js: abstract app.profile with url '/@:username', children main ('') and favorites (rule routing.09)
    {
      path: '/@:username([^/]*)',
      component: ProfilePage,
      meta: {
        state: 'app.profile',
        ownParams: ['username'],
        resolve: {
          profile: ({ params }) =>
            Profile.get(params.username).then(
              (profile) => profile,
              () => go('app.home'),
            ),
        },
      },
      children: [
        { path: '', component: ProfileArticles, meta: { state: 'app.profile.main', title: 'Profile' } },
        { path: 'favorites', component: ProfileArticles, meta: { state: 'app.profile.favorites', title: 'Favorites' } },
      ],
    },
    // $urlRouterProvider.otherwise('/') (rule routing.10)
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ];

  const router = createRouter({
    history: createWebHashHistory(),
    routes,
    // ui-router 0.4: case-sensitive URLs, strict trailing slashes
    sensitive: true,
    strict: true,
  });
  setRouter(router);

  const appState = { name: 'app', ownParams: [], resolve: { auth: () => user().verifyAuth() } };

  router.beforeEach(async (to, from) => {
    const reload = takeReloadRequest();
    const toPath = [
      appState,
      ...to.matched.map((r) => ({ name: r.meta.state, ownParams: r.meta.ownParams || [], resolve: r.meta.resolve })),
    ];
    const fromPath = from.matched.length ? ['app', ...from.matched.map((r) => r.meta.state)] : [];

    let keep = 0;
    if (!reload) {
      while (
        keep < toPath.length &&
        keep < fromPath.length &&
        toPath[keep].name === fromPath[keep] &&
        toPath[keep].ownParams.every((k) => to.params[k] === from.params[k])
      ) {
        keep++;
      }
    }

    const fromViews = from.meta.$views || [];
    const locals = keep > 0 ? Object.assign({}, from.meta.$locals) : {};
    const invocations = [];
    for (let i = keep; i < toPath.length; i++) {
      for (const [name, fn] of Object.entries(toPath[i].resolve || {})) {
        invocations.push(
          Promise.resolve()
            .then(() => fn({ params: to.params }))
            .then((value) => [name, value]),
        );
      }
    }
    const results = await Promise.all(invocations).then(
      (values) => values,
      () => null,
    );
    if (results === null) return false;
    for (const [name, value] of results) locals[name] = value;

    const views = fromViews.slice(0, keep);
    for (let i = keep; i < toPath.length; i++) views[i] = ++viewSeq;
    to.meta.$views = views;
    to.meta.$locals = locals;
    return true;
  });

  // app.run.js: the page title on $stateChangeSuccess (rule routing.15)
  router.afterEach((to, from, failure) => {
    if (failure) return;
    const state = to.matched[to.matched.length - 1];
    setPageTitle(state && state.meta.title);
  });

  return router;
}

let viewSeq = 0;

// $rootScope.setPageTitle
export function setPageTitle(title) {
  let pageTitle = '';
  if (title) {
    pageTitle += title;
    pageTitle += ' \u2014 ';
  }
  pageTitle += AppConstants.appName;
  document.title = pageTitle;
}
