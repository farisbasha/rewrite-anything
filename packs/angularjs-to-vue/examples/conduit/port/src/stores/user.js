// user.service.js as a Pinia store (rules state.01, http.06). `current` is what the templates read (header, show-authed).
import { defineStore } from 'pinia';
import { AppConstants } from '../config.js';
import { http } from '../services/http.js';
import { JWT } from '../services/jwt.js';
import { go, reloadCurrentState } from '../router/state.js';

export const useUserStore = defineStore('user', {
  state: () => ({ current: null }),
  actions: {
    attemptAuth(type, credentials) {
      const route = type === 'login' ? '/login' : '';
      return http({
        url: AppConstants.api + '/users' + route,
        method: 'POST',
        data: { user: credentials },
      }).then((res) => {
        JWT.save(res.data.user.token);
        this.current = res.data.user;
        return res;
      });
    },

    update(fields) {
      return http({
        url: AppConstants.api + '/user',
        method: 'PUT',
        data: { user: fields },
      }).then((res) => {
        this.current = res.data.user;
        return res.data.user;
      });
    },

    // $state.go($state.$current, null, { reload: true })
    logout() {
      this.current = null;
      JWT.destroy();
      reloadCurrentState();
    },

    // The original makes a new request each time it is called while the user is not known yet (no promise is shared):
    // the abstract state's resolve and ensureAuthIs() of the first state both ask on a full load with a token.
    verifyAuth() {
      if (!JWT.get()) return Promise.resolve(false);
      if (this.current) return Promise.resolve(true);
      return http({
        url: AppConstants.api + '/user',
        method: 'GET',
        headers: { Authorization: 'Token ' + JWT.get() },
      }).then(
        (res) => {
          this.current = res.data.user;
          return true;
        },
        () => {
          JWT.destroy();
          return false;
        },
      );
    },

    ensureAuthIs(bool) {
      return this.verifyAuth().then((authValid) => {
        if (authValid !== bool) {
          go('app.home');
          return false;
        }
        return true;
      });
    },
  },
});
