// <Link to state>: the hash address in href (as HashRouter writes it), and a click that navigates with the route state
// (routing.06, routing.07). No scroll or focus reset: React Router without ScrollRestoration leaves both alone.
import { goto } from '$app/navigation';

export const href = (to) => `#${to}`;

export function navigate(to, { replace = false, state } = {}) {
  return goto(`#${to}`, { replace, reset: false, ...(state ? { state: JSON.parse(JSON.stringify(state)) } : {}) });
}

/** The router path of the current address: `/article/x` for `#/article/x`. */
export function pathOf(url) {
  return decodeURIComponent(url.hash.replace(/^#/, '').replace(/[?#].*/, '')) || '/';
}

/** `useLocation().state`: SvelteKit's `page.state` is `{}` when a navigation carried none, React Router's state is null. */
export function routeState(page) {
  return page.state && Object.keys(page.state).length > 0 ? page.state : null;
}
