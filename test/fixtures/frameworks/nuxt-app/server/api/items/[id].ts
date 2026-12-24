export default defineEventHandler(async (event) => {
  assertMethod(event, ['GET', 'DELETE']);
  // assertMethod(event, 'PATCH');
  const id = getRouterParam(event, 'id');
  return { id };
});
