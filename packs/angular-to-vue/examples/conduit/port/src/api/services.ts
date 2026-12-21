// The stateless root services (ArticlesService, CommentsService, TagsService, ProfileService) as plain functions (state.02).
import { request } from './http';
import type { Article, ArticleListConfig, Comment, Profile } from './types';

export const articles = {
  query: (config: ArticleListConfig) =>
    request<{ articles: Article[]; articlesCount: number }>(
      'GET',
      `/articles${config.type === 'feed' ? '/feed' : ''}`,
      undefined,
      config.filters,
    ),
  get: async (slug: string) => (await request<{ article: Article }>('GET', `/articles/${slug}`)).article,
  delete: (slug: string) => request<void>('DELETE', `/articles/${slug}`),
  create: async (article: Partial<Article>) => (await request<{ article: Article }>('POST', '/articles', { article })).article,
  update: async (article: Partial<Article>) =>
    (await request<{ article: Article }>('PUT', `/articles/${article.slug}`, { article })).article,
  favorite: async (slug: string) => (await request<{ article: Article }>('POST', `/articles/${slug}/favorite`, {})).article,
  unfavorite: (slug: string) => request<void>('DELETE', `/articles/${slug}/favorite`),
};

export const comments = {
  getAll: async (slug: string) => (await request<{ comments: Comment[] }>('GET', `/articles/${slug}/comments`)).comments,
  add: async (slug: string, payload: string) =>
    (await request<{ comment: Comment }>('POST', `/articles/${slug}/comments`, { comment: { body: payload } })).comment,
  delete: (commentId: string, slug: string) => request<void>('DELETE', `/articles/${slug}/comments/${commentId}`),
};

export const tags = {
  getAll: async () => (await request<{ tags: string[] }>('GET', '/tags')).tags,
};

export const profiles = {
  get: async (username: string) => (await request<{ profile: Profile }>('GET', `/profiles/${username}`)).profile,
  follow: async (username: string) =>
    (await request<{ profile: Profile }>('POST', `/profiles/${username}/follow`, {})).profile,
  unfollow: async (username: string) => (await request<{ profile: Profile }>('DELETE', `/profiles/${username}/follow`)).profile,
};
