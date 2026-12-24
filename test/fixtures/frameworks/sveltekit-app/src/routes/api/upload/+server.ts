export async function POST({ request }) {
  const data = await request.formData();
  return new Response(String(data.get('file')));
}
