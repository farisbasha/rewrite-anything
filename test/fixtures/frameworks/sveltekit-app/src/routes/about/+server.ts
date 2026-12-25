export function GET() {
  return new Response(JSON.stringify({ name: 'about' }), { headers: { 'content-type': 'application/json' } });
}
