export function GET() {
  return new Response('get');
}

export async function fallback({ request }) {
  return new Response(request.method);
}
