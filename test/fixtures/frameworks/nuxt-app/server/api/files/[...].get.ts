export default defineEventHandler((event) => {
  return { path: event.context.params?._ };
});
