import { blogFeed } from './_feed';

export async function GET() {
  return new Response((await blogFeed()).atom1());
}
