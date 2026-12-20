// The original's routes (app.routes.ts, pages/tabs-page/routes.ts) on React Navigation: one root stack (the root
// ion-router-outlet) and, for /app/tabs, a tab navigator with a stack per tab (each ion-tab keeps its own stack).
// navigateByUrl keeps Ionic's directions: `root` (routerDirection="root" of the menu: the stack becomes that page),
// `forward` (router.navigateByUrl / navigate: push, or go back to the page if it is already in the stack, Ionic's
// StackController setForward) and `replaceUrl` (the leaving page is taken out of the stack).
import { CommonActions, StackActions, createNavigationContainerRef } from '@react-navigation/native';
import * as Preferences from './services/storage';
import { isLoggedIn } from './services/user';

export const navigationRef = createNavigationContainerRef();

const ROOT_PAGES = { '/tutorial': 'Tutorial', '/login': 'Login', '/signup': 'Signup', '/support': 'Support', '/account': 'Account' };
export const TABS = { schedule: 'ScheduleTab', speakers: 'SpeakersTab', map: 'MapTab', about: 'AboutTab' };

/** '/app/tabs/schedule/session/5' -> { root: 'App', tab: 'ScheduleTab', stack: [{ name: 'Schedule' }, { name: 'Session', ... }] } */
export function parseUrl(url) {
  const path = url.replace(/[?#].*$/, '').replace(/\/+$/, '') || '/';
  if (path === '/' || path === '') return { url: '/tutorial', root: 'Tutorial' };
  if (ROOT_PAGES[path]) return { url: path, root: ROOT_PAGES[path] };
  let m = /^\/app\/tabs\/(schedule|speakers|map|about)$/.exec(path);
  if (path === '/app' || path === '/app/tabs') m = [null, 'schedule'];
  if (m) {
    const first = { schedule: 'Schedule', speakers: 'SpeakerList', map: 'Map', about: 'About' }[m[1]];
    return { url: `/app/tabs/${m[1]}`, root: 'App', tab: TABS[m[1]], stack: [{ name: first }] };
  }
  m = /^\/app\/tabs\/schedule\/session\/([^/]+)$/.exec(path);
  if (m) return { url: path, root: 'App', tab: 'ScheduleTab', stack: [{ name: 'Session', params: { sessionId: m[1] } }] };
  m = /^\/app\/tabs\/speakers\/session\/([^/]+)$/.exec(path);
  if (m) return { url: path, root: 'App', tab: 'SpeakersTab', stack: [{ name: 'SpeakerSession', params: { sessionId: m[1] } }] };
  m = /^\/app\/tabs\/speakers\/speaker-details\/([^/]+)$/.exec(path);
  if (m) return { url: path, root: 'App', tab: 'SpeakersTab', stack: [{ name: 'SpeakerDetail', params: { speakerId: m[1] } }] };
  return null;
}

/** The url of the page in front (Angular's router.url), for routerLinkActive in the menu. */
export function currentUrl(state = navigationRef.isReady() ? navigationRef.getRootState() : null) {
  if (!state) return '';
  const root = state.routes[state.index];
  if (root.name !== 'App') return Object.keys(ROOT_PAGES).find((k) => ROOT_PAGES[k] === root.name) ?? '';
  const tabs = root.state;
  const tabRoute = tabs ? tabs.routes[tabs.index ?? 0] : { name: 'ScheduleTab' };
  const tab = Object.keys(TABS).find((k) => TABS[k] === tabRoute.name) ?? 'schedule';
  const stack = tabRoute.state;
  const top = stack ? stack.routes[stack.index ?? stack.routes.length - 1] : null;
  if (!top) return `/app/tabs/${tab}`;
  if (top.name === 'Session') return `/app/tabs/schedule/session/${top.params?.sessionId}`;
  if (top.name === 'SpeakerSession') return `/app/tabs/speakers/session/${top.params?.sessionId}`;
  if (top.name === 'SpeakerDetail') return `/app/tabs/speakers/speaker-details/${top.params?.speakerId}`;
  return `/app/tabs/${tab}`;
}

const appRoute = (target) => ({
  name: 'App',
  state: {
    index: Object.values(TABS).indexOf(target.tab),
    routes: Object.values(TABS).map((name) => (name === target.tab ? { name, state: { routes: target.stack } } : { name })),
  },
});
const rootRoute = (target) => (target.root === 'App' ? appRoute(target) : { name: target.root });

// canDeactivate of the page in front (the support page's guard, providers/can-deactivate-support.guard.ts)
let deactivateGuard = null;
export const setDeactivateGuard = (fn) => {
  deactivateGuard = fn;
};
export async function canLeave() {
  if (!deactivateGuard) return true;
  return deactivateGuard();
}

// canMatch / canActivate guards of app.routes.ts
async function guard(target) {
  if (target.root === 'Tutorial') {
    // check-tutorial.guard.ts: a finished tutorial sends the router to the schedule
    if ((await Preferences.get('ion_did_tutorial')) === 'true') return parseUrl('/app/tabs/schedule');
  }
  if (target.root === 'Account' && !(await isLoggedIn())) return parseUrl('/login'); // check-logged-in.guard.ts
  return target;
}

/** router.navigateByUrl(url, { replaceUrl }) / routerLink with routerDirection. Resolves true when it navigated. */
export async function navigateByUrl(url, { direction = 'forward', replaceUrl = false } = {}) {
  if (!navigationRef.isReady()) return false;
  let target = parseUrl(url);
  if (!target) return false;
  if (currentUrl() !== target.url && !(await canLeave())) return false;
  target = await guard(target);
  const state = navigationRef.getRootState();
  if (direction === 'root') {
    navigationRef.dispatch(CommonActions.reset({ index: 0, routes: [rootRoute(target)] }));
    return true;
  }
  if (replaceUrl) {
    const routes = state.routes.slice(0, state.index).map((r) => ({ ...r }));
    routes.push(rootRoute(target));
    navigationRef.dispatch(CommonActions.reset({ index: routes.length - 1, routes }));
    return true;
  }
  const existing = state.routes.findIndex((r) => r.name === target.root);
  if (target.root !== 'App') {
    if (existing >= 0) navigationRef.dispatch(StackActions.popTo(target.root));
    else navigationRef.dispatch(StackActions.push(target.root));
    return true;
  }
  if (existing < 0) {
    navigationRef.dispatch(StackActions.push('App', { screen: target.tab, params: { screen: target.stack[0].name, params: target.stack[0].params } }));
    return true;
  }
  if (existing !== state.index) navigationRef.dispatch(StackActions.popTo('App'));
  const page = target.stack[0];
  const tabRoot = { ScheduleTab: 'Schedule', SpeakersTab: 'SpeakerList', MapTab: 'Map', AboutTab: 'About' }[target.tab];
  if (page.name === tabRoot) {
    // the tab's root page: select the tab and go back to its root (setForward keeps the views up to it)
    navigationRef.navigate('App', { screen: target.tab });
    const app = navigationRef.getRootState().routes.find((r) => r.name === 'App');
    const tabStack = app?.state?.routes?.find((r) => r.name === target.tab)?.state;
    if (tabStack?.key && tabStack.routes.length > 1) navigationRef.dispatch({ ...StackActions.popTo(tabRoot), target: tabStack.key });
  } else {
    navigationRef.navigate('App', { screen: target.tab, params: { screen: page.name, params: page.params } });
  }
  return true;
}

/** ion-back-button: pop when the outlet can go back, otherwise open defaultHref as a back navigation. */
export function backOr(navigation, defaultHref) {
  // the tab's own outlet: its stack, not the root stack under the tabs
  if (navigation.getState().index > 0) {
    navigation.goBack();
    return;
  }
  const target = parseUrl(defaultHref);
  const page = target?.root === 'App' ? target.stack[0] : null;
  if (page && navigation.getState().routeNames.includes(page.name)) navigation.dispatch(StackActions.replace(page.name, page.params));
  else navigateByUrl(defaultHref);
}
