// AuthContext.jsx -> a $state object shared with setContext/getContext (context.01, context.02, context.05).
import { getContext, setContext } from 'svelte';
import getUser from '../services/getUser.js';

const KEY = Symbol('auth');

// Read once per page load, at module load, as the original does.
const loggedIn = typeof localStorage === 'undefined' ? null : JSON.parse(localStorage.getItem('loggedUser'));

const authState = {
  headers: null,
  isAuth: false,
  loggedUser: {
    bio: null,
    email: '',
    image: null,
    token: '',
    username: '',
  },
};

/** The provider: call once in the root layout. */
export function provideAuth() {
  const auth = $state(structuredClone(loggedIn || authState));

  // setAuthState(value) or setAuthState(updater), as React's setter: the whole value is replaced.
  auth.setAuthState = (next) => {
    const value = typeof next === 'function' ? next($state.snapshot(auth)) : next;
    auth.headers = value.headers;
    auth.isAuth = value.isAuth;
    auth.loggedUser = value.loggedUser;
  };

  // useEffect(..., [headers]): refetch the user whenever the headers change.
  $effect(() => {
    const headers = auth.headers;
    if (!headers) return;

    getUser({ headers: $state.snapshot(headers) })
      .then((loggedUser) => {
        auth.loggedUser = loggedUser;
      })
      .catch(console.error);
  });

  setContext(KEY, auth);
  return auth;
}

export function useAuth() {
  return getContext(KEY);
}
