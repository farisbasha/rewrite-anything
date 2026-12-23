module.exports = {
  title: 'Fixture docs',
  url: 'https://example.com',
  baseUrl: '/',
  presets: [['@docusaurus/preset-classic', { docs: { sidebarPath: './sidebars.js' }, blog: { path: './blog' } }]],
  themeConfig: { algolia: { appId: 'APP', apiKey: 'key', indexName: 'fixture' } },
}
