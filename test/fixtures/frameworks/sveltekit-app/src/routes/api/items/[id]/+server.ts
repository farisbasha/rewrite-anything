import { error, json } from '@sveltejs/kit';

const handler = async ({ params, request }) => {
  if (!request.headers.get('Authorization')) error(401);
  return json({ id: params.id });
};

export const GET = handler;
export { handler as PUT };
