export default defineEventHandler(async () => {
  return db.item.findMany();
});
