// core/auth/services/user.service.ts as a Pinia store (state.01). The two BehaviorSubjects become refs (rxjs.01); their
// distinctUntilChanged is what a ref already does (rxjs.02); isAuthenticated is a computed (rxjs.03).
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { type HttpError, request, setUnauthorizedHandler } from '../api/http';
import type { User } from '../api/types';
import router from '../router';
import { jwt } from './jwt';

export type AuthState = 'authenticated' | 'unauthenticated' | 'unavailable' | 'loading';

export const useUserStore = defineStore('user', () => {
  const currentUser = ref<User | null>(null);
  const authState = ref<AuthState>('loading');
  const isAuthenticated = computed(() => !!currentUser.value);

  let retryAttempt = 0;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  const cancelRetry = () => {
    if (retryTimer) clearTimeout(retryTimer);
    retryTimer = null;
  };

  function setAuth(user: User) {
    cancelRetry();
    retryAttempt = 0;
    jwt.saveToken(user.token);
    currentUser.value = user;
    authState.value = 'authenticated';
  }

  function purgeAuth() {
    cancelRetry();
    retryAttempt = 0;
    jwt.destroyToken();
    currentUser.value = null;
    authState.value = 'unauthenticated';
  }

  // 2 s, 4 s, 8 s, 16 s, 16 s ... while the server answers 5XX (rxjs.10)
  function scheduleRetry() {
    cancelRetry();
    if (!jwt.getToken()) return;
    const delaySeconds = Math.min(2 * 2 ** retryAttempt, 16);
    retryAttempt++;
    retryTimer = setTimeout(() => {
      if (jwt.getToken()) {
        authState.value = 'loading';
        void getCurrentUser();
      }
    }, delaySeconds * 1000);
  }

  // GET /user: 4XX signs out, 5XX or no answer keeps the token and retries. Errors end here (catchError(() => EMPTY), rxjs.11).
  async function getCurrentUser(): Promise<void> {
    try {
      const { user } = await request<{ user: User }>('GET', '/user');
      setAuth(user);
    } catch (e) {
      const status = (e as HttpError).status;
      if (status >= 400 && status < 500) purgeAuth();
      else {
        currentUser.value = null;
        authState.value = 'unavailable';
        scheduleRetry();
      }
    }
  }

  // provideAppInitializer: awaited before the router's first navigation and the mount (http.06)
  async function init() {
    if (jwt.getToken()) await getCurrentUser();
    else purgeAuth();
  }

  async function login(credentials: { email: string; password: string }) {
    const data = await request<{ user: User }>('POST', '/users/login', { user: credentials });
    setAuth(data.user);
    return data;
  }

  async function register(credentials: { username: string; email: string; password: string }) {
    const data = await request<{ user: User }>('POST', '/users', { user: credentials });
    setAuth(data.user);
    return data;
  }

  function logout() {
    purgeAuth();
    void router.push('/');
  }

  async function update(user: Partial<User>) {
    const data = await request<{ user: User }>('PUT', '/user', { user });
    currentUser.value = data.user;
    return data;
  }

  setUnauthorizedHandler(purgeAuth);

  return { currentUser, authState, isAuthenticated, init, login, register, logout, update, setAuth, purgeAuth, getCurrentUser };
});
