// articles.service.js (rule state.03)
import { AppConstants } from '../config.js';
import { http } from './http.js';

export const Articles = {
  // config: { type: 'all' | 'feed', filters: { ...url params } }
  query(config) {
    return http({
      url: AppConstants.api + '/articles' + (config.type === 'feed' ? '/feed' : ''),
      method: 'GET',
      params: config.filters ? config.filters : null,
    }).then((res) => res.data);
  },

  get(slug) {
    if (!slug.replace(' ', '')) {
      return Promise.reject('Article slug is empty');
    }
    return http({
      url: AppConstants.api + '/articles/' + slug,
      method: 'GET',
    }).then((res) => res.data.article);
  },

  destroy(slug) {
    return http({
      url: AppConstants.api + '/articles/' + slug,
      method: 'DELETE',
    });
  },

  save(article) {
    const request = {};
    if (article.slug) {
      request.url = `${AppConstants.api}/articles/${article.slug}`;
      request.method = 'PUT';
      delete article.slug;
    } else {
      request.url = `${AppConstants.api}/articles`;
      request.method = 'POST';
    }
    request.data = { article: article };
    return http(request).then((res) => res.data.article);
  },

  favorite(slug) {
    return http({
      url: AppConstants.api + '/articles/' + slug + '/favorite',
      method: 'POST',
    });
  },

  unfavorite(slug) {
    return http({
      url: AppConstants.api + '/articles/' + slug + '/favorite',
      method: 'DELETE',
    });
  },
};
