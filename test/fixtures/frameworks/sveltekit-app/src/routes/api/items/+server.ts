import { json } from '@sveltejs/kit';
import { db, items } from '$lib/server/db';

export async function GET() {
  return json(await db.select().from(items));
}

// export function DELETE() {}
/*
export const PATCH = () => new Response();
*/

export const POST = async ({ request }) => {
  const body = await request.json();
  return json(body, { status: 201 });
};
