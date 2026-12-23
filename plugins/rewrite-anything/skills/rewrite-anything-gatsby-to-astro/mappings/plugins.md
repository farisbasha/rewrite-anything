---
when: phase=port|fix, mode=app
level: should
check: review
evidence: packs/gatsby-to-astro/proof/PORT-LOG.md (entries 5, 8, 20); https://github.com/gatsbyjs/gatsby/blob/gatsby-plugin-sitemap%406.14.0/packages/gatsby-plugin-sitemap/src/internals.js (default serialize: `changefreq: `daily`, priority: 0.7`); https://docs.astro.build/en/guides/integrations-guide/sitemap/ ("`sitemap-index.xml` links to all the numbered sitemap files"; "needs to know your site's deployed URL"); https://docs.astro.build/en/recipes/rss/ ("Set the `content` key on `rss.items` to provide the full content of a post as HTML"); https://docs.astro.build/en/guides/migrate-to-astro/from-gatsby/ ("You may find it useful to install some of Astro's optional integrations"); packs/gatsby-to-nextjs/mappings/original-behaviour.md (keep.06, keep.07)
---
# Gatsby plugins to Astro integrations

| id | Gatsby | Astro | Why |
|---|---|---|---|
| plugins.01 | `gatsby-plugin-sitemap` (`/sitemap-index.xml`, `/sitemap-0.xml`) | `@astrojs/sitemap` with `site` set in `astro.config.mjs`; its `filter` drops pages the original left out (the 404 page); `changefreq: 'daily'` and `priority: 0.7`, which gatsby-plugin-sitemap's default `serialize` writes on every entry | Same file names, so search engines keep the address; without `site` no sitemap is written. Without the two options every `<url>` loses its `<changefreq>` and `<priority>` (lumen API run 51310289854: `/sitemap-0.xml` differed in exactly these on all 27 entries). |
| plugins.02 | `gatsby-plugin-feed` with a `serialize` and a GraphQL query | An endpoint `src/pages/rss.xml.js` calling `rss()` from `@astrojs/rss` over `getCollection`; full HTML in `content` | Keep the feed's address, item order, `link` and `guid` exactly: readers key items on them. |
| plugins.03 | `gatsby-plugin-mdx` | `@astrojs/mdx` (`npx astro add mdx`) | The from-Gatsby guide lists MDX among the optional integrations; the sample has no MDX, so nothing more is claimed here. |
| plugins.04 | `gatsby-plugin-manifest` (icons resized at build, `?v=<md5>` in the head links) | A static `manifest.webmanifest` and icons in `public/`, or an endpoint that writes them | No official integration; keep the icon addresses the head links name. |
| plugins.05 | `gatsby-plugin-sass` with CSS modules | Import the same `.module.scss` files with `sass` installed; check how the module exports kebab-case class names before reading them as `styles.fooBar` | Gatsby exported them in camelCase; Next.js kept them as written and every lookup was `undefined` (gatsby-to-nextjs/pages.10). |
| plugins.06 | `gatsby-plugin-google-gtag`, analytics plugins | The vendor's snippet in the layout's `<head>`, `is:inline` | No plugin layer; the snippet runs as written. |
| plugins.07 | `gatsby-transformer-remark` with its remark plugins | Add `@astrojs/markdown-remark` to the dependencies before using `markdown.remarkPlugins` | Astro 7 builds markdown with Sätteri by default and stops with an error asking for `@astrojs/markdown-remark` when remark plugins are configured. |
