// gatsby-plugin-feed 5.14 as an endpoint at the same address (pack rule plugins.02). The plugin builds the feed with the `rss`
// library 1.2.2 (`new RSS(setup(locals))`, then `feed.item()` for every object lumen's `serialize` returns, then `feed.xml()`);
// @astrojs/rss writes another document (other namespaces, no CDATA, its own channel link), so the port uses the same library
// with the same options:
// - the channel: lumen's feed query selects only `siteMetadata.url`, so setup() passes `url`, `title`, `output` and the plugin's
//   `generator: "GatsbyJS"`; with no `site_url` the library writes its default channel link and the title as the description;
// - the items: the 1000 newest posts (`template: post`, not drafts), each with the four frontmatter fields the query selects,
//   link and guid = site url + (frontmatter.slug || fields.slug), and the post's HTML in content:encoded (with
//   gatsby-remark-images' HTML as written, remark-gatsby.mjs).
import RSS from 'rss';
import { restoreGatsbyHtml } from '@/lib/remark-gatsby.mjs';
import { posts, site } from '@/lib/site';

export async function GET() {
  const feed = new RSS({ url: site.url, title: site.title, generator: 'GatsbyJS', output: '/rss.xml' });
  for (const n of (await posts()).slice(0, 1000)) {
    const { title, slug, date, description } = n.entry.data;
    feed.item({
      title,
      slug,
      date,
      description,
      url: site.url + n.path,
      guid: site.url + n.path,
      custom_elements: [{ 'content:encoded': restoreGatsbyHtml(n.entry.rendered?.html ?? '') }],
    });
  }
  return new Response(feed.xml());
}
