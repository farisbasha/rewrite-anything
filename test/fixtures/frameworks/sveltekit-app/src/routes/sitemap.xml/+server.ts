export const prerender = true;

export function GET({ setHeaders }) {
  setHeaders({ 'cache-control': 'max-age=3600' });
  return new Response('<urlset />');
}
