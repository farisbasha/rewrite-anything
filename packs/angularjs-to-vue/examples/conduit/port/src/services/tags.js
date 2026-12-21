// tags.service.js (rule state.03)
import { AppConstants } from '../config.js';
import { http } from './http.js';

export const Tags = {
  getAll() {
    return http({
      url: AppConstants.api + '/tags',
      method: 'GET',
    }).then((res) => res.data.tags);
  },
};
