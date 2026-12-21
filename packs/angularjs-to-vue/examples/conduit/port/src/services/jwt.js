// jwt.service.js (rule state.02): the same localStorage key, read and written as the original does.
import { AppConstants } from '../config.js';

export const JWT = {
  save(token) {
    window.localStorage[AppConstants.jwtKey] = token;
  },
  get() {
    return window.localStorage[AppConstants.jwtKey];
  },
  destroy() {
    window.localStorage.removeItem(AppConstants.jwtKey);
  },
};
