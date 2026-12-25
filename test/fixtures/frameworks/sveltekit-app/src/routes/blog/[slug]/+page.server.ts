import { error } from '@sveltejs/kit';

export async function load({ params }) {
  if (!params.slug) error(404);
  return { post: { title: params.slug } };
}

export const actions = {
  default: async () => ({ liked: true }),
};
