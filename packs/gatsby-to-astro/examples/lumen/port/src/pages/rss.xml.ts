// gatsby-plugin-feed as an endpoint with @astrojs/rss (pack rule plugins.02): the same address, the posts newest first, the
// original's link and guid (site url + path, no trailing slash) and the HTML of each post in content:encoded.
import rss from '@astrojs/rss';
import { posts, site } from '@/lib/site';

export async function GET() {
  const items = (await posts()).map((n) => ({
    title: n.entry.data.title,
    description: n.entry.data.description,
    pubDate: new Date(n.entry.data.date ?? 0),
    link: site.url + n.path,
    customData: n.entry.rendered?.html ? `<content:encoded><![CDATA[${n.entry.rendered.html}]]></content:encoded>` : '',
  }));
  return rss({
    title: site.title,
    description: site.description,
    site: site.url,
    items,
    xmlns: { content: 'http://purl.org/rss/1.0/modules/content/' },
    trailingSlash: false,
  });
}
