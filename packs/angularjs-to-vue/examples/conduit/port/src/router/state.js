// What ui-router 0.4.3 gives the templates and controllers, computed from Vue Router's current route:
//   stateHref()     ui-sref's href ($state.href: inherit + lossy, UrlMatcher.format, '#' + hashPrefix '')   rule routing.11
//   stateIncludes() ui-sref-active's test ($state.includes(name, params))                                   rule routing.12
//   go()            $state.go(name, params)                                                                 rule routing.13
//   reloadCurrentState() $state.go($state.$current, null, { reload: true })
// The state of a route record is its `meta.state`; the abstract `app` state has no record (App.vue is its view).

// ui-router state tree: url pattern of each navigable state and the parameters of the state and its parents.
const STATES = {
  app: { params: [] },
  'app.home': { params: [], url: () => '/' },
  'app.login': { params: [], url: () => '/login' },
  'app.register': { params: [], url: () => '/register' },
  'app.settings': { params: [], url: () => '/settings' },
  'app.editor': { params: ['slug'], url: (p) => '/editor/' + encodeParam(p.slug) },
  'app.article': { params: ['slug'], url: (p) => '/article/' + encodeParam(p.slug) },
  'app.profile': { params: ['username'], url: (p) => '/@' + encodeParam(p.username) },
  'app.profile.main': { params: ['username'], url: (p) => '/@' + encodeParam(p.username) },
  'app.profile.favorites': { params: ['username'], url: (p) => '/@' + encodeParam(p.username) + '/favorites' },
};

let router = null;
export function setRouter(r) {
  router = r;
}

// ui-router's string type encode (valToString) then UrlMatcher.format's encodeURIComponent; null/undefined is ''.
function encodeParam(val) {
  if (val == null) return '';
  return encodeURIComponent(String(val).replace(/(~|\/)/g, (m) => ({ '~': '~~', '/': '~2F' })[m]));
}

function pathOf(name) {
  const parts = name.split('.');
  return parts.map((_, i) => parts.slice(0, i + 1).join('.'));
}

// The current state's path (['app', 'app.profile', 'app.profile.main']) and its params ($stateParams).
export function currentStatePath(route) {
  if (!route.matched.length) return [];
  return ['app', ...route.matched.map((r) => r.meta.state)];
}

// $state.href(name, params) with the default options { lossy: true, inherit: true, relative: $state.$current }
export function stateHref(route, name, params) {
  const target = pathOf(name);
  const current = currentStatePath(route);
  const inherited = {};
  // inheritParams(): the params of the states both paths share, taken from $stateParams
  for (let i = 0; i < target.length && i < current.length && target[i] === current[i]; i++) {
    for (const key of STATES[target[i]].params) {
      if (!(key in inherited)) inherited[key] = route.params[key];
    }
  }
  const all = Object.assign({}, inherited, params || {});
  return '#' + STATES[name].url(all);
}

// $state.includes(name, params): the state is in the current path and every given param of the state equals $stateParams
export function stateIncludes(route, name, params) {
  const current = currentStatePath(route);
  if (current.indexOf(name) === -1) return false;
  if (!params) return true;
  for (const key of Object.keys(params)) {
    if (STATES[name].params.indexOf(key) !== -1 && route.params[key] != params[key]) return false;
  }
  return true;
}

export function stateUrl(name, params) {
  return STATES[name].url(params || {});
}

// $state.go(name, params): a new transition; a pending one is superseded (Vue Router cancels it).
// `force`: ui-router 0.4.3 transitionTo() with the current state and params (shouldSkipReload) changes nothing but still
// writes the state's URL and cancels the pending transition, e.g. ensureAuthIs(false) on a hash change to #/login while
// the home page is shown: the address goes back to #/. Without `force` Vue Router would answer "duplicated" and leave
// the address at #/login. The router's guard sees that nothing changes and keeps every view (router/index.js).
export function go(name, params) {
  const current = router.currentRoute.value;
  const href = stateHref(current, name, params);
  return router.push({ path: href.slice(1), force: true });
}

let reloadRequested = false;
export function takeReloadRequest() {
  const r = reloadRequested;
  reloadRequested = false;
  return r;
}

// $state.go($state.$current, null, { reload: true }): every state of the path, `app` included, is entered again
export function reloadCurrentState() {
  const current = router.currentRoute.value;
  reloadRequested = true;
  return router.push({ path: current.path, query: current.query, hash: current.hash, force: true });
}

// ui-sref's click hook: a plain left click goes to the state ($state.go) instead of following the link
export function srefClick(event) {
  const el = event.currentTarget;
  if (event.button > 1 || event.ctrlKey || event.metaKey || event.shiftKey || el.getAttribute('target')) return;
  const href = el.getAttribute('href');
  event.preventDefault();
  if (href == null) return;
  router.push(href.replace(/^#/, ''));
}
