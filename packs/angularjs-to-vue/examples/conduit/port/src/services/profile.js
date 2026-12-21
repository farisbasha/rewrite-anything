// profile.service.js (rule state.03)
import { AppConstants } from '../config.js';
import { http } from './http.js';

export const Profile = {
  get(username) {
    return http({
      url: AppConstants.api + '/profiles/' + username,
      method: 'GET',
    }).then((res) => res.data.profile);
  },

  follow(username) {
    return http({
      url: AppConstants.api + '/profiles/' + username + '/follow',
      method: 'POST',
    }).then((res) => res.data);
  },

  unfollow(username) {
    return http({
      url: AppConstants.api + '/profiles/' + username + '/follow',
      method: 'DELETE',
    }).then((res) => res.data);
  },
};
