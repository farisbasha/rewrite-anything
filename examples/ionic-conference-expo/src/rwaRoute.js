// rewrite-anything proof hook: the port's copy of the original's build-time hook (src/app/rwa-route.ts, added by
// examples/ionic-conference-expo/original/original.patch). Not part of the application: on a cold start from an
// ioniconfexpo://<screen> link it opens that screen with the same navigateByUrl(route, { replaceUrl: true }) call, once
// the start-up page has entered, and for the states that are not routes it then calls the handler the button calls (the
// schedule's filter button, the menu button, the About page's options button). A launch without such a link is left alone.
import { Linking } from 'react-native';
import { navigateByUrl } from './nav';

const ROUTES = {
  tutorial: '/tutorial',
  schedule: '/app/tabs/schedule',
  'schedule-filter': '/app/tabs/schedule',
  menu: '/app/tabs/schedule',
  session: '/app/tabs/schedule/session/5',
  speakers: '/app/tabs/speakers',
  speaker: '/app/tabs/speakers/speaker-details/1',
  about: '/app/tabs/about',
  'about-popover': '/app/tabs/about',
  login: '/login',
  signup: '/signup',
  support: '/support',
  account: '/account',
};

// the pages register the handler of the button the hook presses (Schedule: presentFilter, About: presentPopover)
const handlers = new Map();
export function onRwaPress(name, fn) {
  handlers.set(name, fn);
  return () => {
    if (handlers.get(name) === fn) handlers.delete(name);
  };
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// md page transition (280ms, utils/transition/md.transition.js) and the original hook's 500ms after it
const SETTLE = 280 + 500;

export async function openRwaRoute(menuRef) {
  const url = (await Linking.getInitialURL()) ?? '';
  if (!url.startsWith('ioniconfexpo://')) return;
  const name = url.substring('ioniconfexpo://'.length).replace(/^\/+/, '').replace(/[/?#].*$/, '');
  const route = ROUTES[name];
  if (!route) return;
  await sleep(SETTLE);
  await navigateByUrl(route, { replaceUrl: true });
  if (name === 'menu') {
    await sleep(SETTLE);
    menuRef.current.open();
  } else if (name === 'schedule-filter' || name === 'about-popover') {
    for (let i = 0; i < 100 && !handlers.has(name); i++) await sleep(100);
    await sleep(SETTLE);
    handlers.get(name)?.();
  }
}
