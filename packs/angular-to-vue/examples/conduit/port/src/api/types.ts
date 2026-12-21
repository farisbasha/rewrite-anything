// core/auth/user.model.ts, features/*/models: the API's shapes.
export interface User {
  email: string;
  token: string;
  username: string;
  bio: string | null;
  image: string | null;
}
export interface Profile {
  username: string;
  bio: string | null;
  image: string | null;
  following: boolean;
}
export interface Article {
  slug: string;
  title: string;
  description: string;
  body: string;
  tagList: string[];
  createdAt: string;
  updatedAt: string;
  favorited: boolean;
  favoritesCount: number;
  author: Profile;
}
export interface Comment {
  id: string;
  body: string;
  createdAt: string;
  author: Profile;
}
export interface ArticleListConfig {
  type: string;
  filters: { tag?: string; author?: string; favorited?: string; limit?: number; offset?: number };
}
export interface Errors {
  errors: Record<string, string | string[]>;
}
