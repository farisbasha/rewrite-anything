// comments.service.js (rule state.03)
import { AppConstants } from '../config.js';
import { http } from './http.js';

export const Comments = {
  add(slug, payload) {
    return http({
      url: `${AppConstants.api}/articles/${slug}/comments`,
      method: 'POST',
      data: { comment: { body: payload } },
    }).then((res) => res.data.comment);
  },

  getAll(slug) {
    return http({
      url: `${AppConstants.api}/articles/${slug}/comments`,
      method: 'GET',
    }).then((res) => res.data.comments);
  },

  destroy(commentId, articleSlug) {
    return http({
      url: `${AppConstants.api}/articles/${articleSlug}/comments/${commentId}`,
      method: 'DELETE',
    });
  },
};
