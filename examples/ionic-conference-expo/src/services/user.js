// providers/user.service.ts: favourites in memory only (gone after a restart, as in the original), login state and
// username in storage, and the `user:login` / `user:signup` / `user:logout` window events the menu listens to.
import * as Preferences from './storage';

const HAS_LOGGED_IN = 'hasLoggedIn';
const listeners = new Set();
const favListeners = new Set();

export const favorites = [];

export const onUserEvent = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const dispatch = (name) => listeners.forEach((fn) => fn(name));

export const onFavoritesChange = (fn) => {
  favListeners.add(fn);
  return () => favListeners.delete(fn);
};
const favChanged = () => favListeners.forEach((fn) => fn());

export const hasFavorite = (sessionName) => favorites.indexOf(sessionName) > -1;

export function addFavorite(sessionName) {
  favorites.push(sessionName);
  favChanged();
}

export function removeFavorite(sessionName) {
  const index = favorites.indexOf(sessionName);
  if (index > -1) favorites.splice(index, 1);
  favChanged();
}

export const setUsername = (username) => Preferences.set('username', username);
export const getUsername = () => Preferences.get('username');
export const isLoggedIn = async () => (await Preferences.get(HAS_LOGGED_IN)) === 'true';

export async function login(username) {
  await Preferences.set(HAS_LOGGED_IN, 'true');
  setUsername(username);
  dispatch('user:login');
  return true;
}

export async function signup(username) {
  await Preferences.set(HAS_LOGGED_IN, 'true');
  setUsername(username);
  dispatch('user:signup');
  return true;
}

export async function logout() {
  await Preferences.remove(HAS_LOGGED_IN);
  await Preferences.remove('username');
  dispatch('user:logout');
}
