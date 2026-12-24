export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  return db.item.create({ data: body });
});
