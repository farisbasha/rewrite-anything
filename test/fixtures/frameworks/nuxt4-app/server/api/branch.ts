export default defineEventHandler(async (event) => {
  if (isMethod(event, 'POST')) return readBody(event);
  return { ok: true };
});
