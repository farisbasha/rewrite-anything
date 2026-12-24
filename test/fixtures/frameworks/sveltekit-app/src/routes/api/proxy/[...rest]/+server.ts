export const fallback = async ({ request, params }) => {
  return fetch(`https://upstream.example/${params.rest}`, { method: request.method });
};
