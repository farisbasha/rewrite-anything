export default {
  extensions: ['.svelte', '.svx'],
  kit: {
    files: {
      hooks: { server: 'app/hooks.server' },
      routes: 'app/pages',
    },
  },
};
