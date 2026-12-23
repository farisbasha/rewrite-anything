import { SitemapStream, streamToPromise } from 'sitemap';
import { getCollection } from 'astro:content';
import docs from '../generated/docs.json';

// pages.06: the sitemap Docusaurus 2.0.1 writes (@docusaurus/plugin-sitemap lib/createSitemap.js): every route but the 404 page,
// changefreq weekly, priority 0.5 (the plugin's defaults), written by the same library and version (sitemap 7.1.1). A doc with
// `slug: /` is the route `/docs/` (the docs plugin's base path). Starlight's own sitemap-index.xml is kept as well.
export async function GET() {
  const posts = (await getCollection('blog')).map((p) => p.data.url);
  const pages = ['/', '/blog', ...posts, '/blog/archive', '/help', '/search', '/users'];
  const docRoutes = Object.values(docs as Record<string, { url: string }>).map((d) => (d.url === '/docs' ? '/docs/' : d.url));
  const stream = new SitemapStream({ hostname: 'https://testing-library.com' });
  for (const url of [...pages, ...docRoutes]) stream.write({ url, changefreq: 'weekly', priority: 0.5 });
  stream.end();
  return new Response((await streamToPromise(stream)).toString());
}
