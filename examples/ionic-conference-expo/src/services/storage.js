// Capacitor Preferences (`@capacitor/preferences` get/set/remove, string values) on AsyncStorage, with the same keys:
// `hasLoggedIn`, `username` (providers/user.service.ts), `ion_did_tutorial` (pages/tutorial/tutorial.ts,
// providers/check-tutorial.guard.ts), `appearance` (app.component.ts). The seed writes them into databases/RKStorage.
import AsyncStorage from '@react-native-async-storage/async-storage';

export const KEYS = ['hasLoggedIn', 'username', 'ion_did_tutorial', 'appearance'];

// read once before the first screen shows, so the start-up route and the menu do not flash a wrong state
const cache = new Map();

export async function preload() {
  const pairs = await AsyncStorage.multiGet(KEYS);
  for (const [k, v] of pairs) cache.set(k, v);
}

/** Preferences.get: `{ value }`, null when unset. */
export async function get(key) {
  if (cache.has(key)) return cache.get(key);
  const v = await AsyncStorage.getItem(key);
  cache.set(key, v);
  return v;
}

export const getCached = (key) => (cache.has(key) ? cache.get(key) : null);

export async function set(key, value) {
  cache.set(key, value);
  await AsyncStorage.setItem(key, value);
}

export async function remove(key) {
  cache.set(key, null);
  await AsyncStorage.removeItem(key);
}
