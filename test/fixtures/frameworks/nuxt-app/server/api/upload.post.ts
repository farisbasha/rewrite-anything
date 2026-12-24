export default defineEventHandler(async (event) => {
  const parts = await readMultipartFormData(event);
  return { files: parts?.length ?? 0 };
});
