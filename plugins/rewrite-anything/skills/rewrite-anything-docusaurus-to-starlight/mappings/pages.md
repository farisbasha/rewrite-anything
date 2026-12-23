---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://starlight.astro.build/guides/pages/
---
# React pages, last update, blog, 404

Port: [src/pages/](../examples/testing-library-docs/port/src/pages/), [src/components/](../examples/testing-library-docs/port/src/components/). Upstream: Starlight custom pages
(https://starlight.astro.build/guides/pages/), front matter (https://starlight.astro.build/reference/frontmatter/), the
Docusaurus blog (https://docusaurus.io/docs/2.x/blog).

| id | Docusaurus 2 | Astro Starlight | Why |
|---|---|---|---|
| pages.01 | React pages in `src/pages` with `@theme/Layout` ([index.js](https://github.com/testing-library/testing-library-docs/blob/1f73e6ed196041116d5b924a375651c3c0344c5f/src/pages/index.js), [help.js](https://github.com/testing-library/testing-library-docs/blob/1f73e6ed196041116d5b924a375651c3c0344c5f/src/pages/help.js), [users.js](https://github.com/testing-library/testing-library-docs/blob/1f73e6ed196041116d5b924a375651c3c0344c5f/src/pages/users.js)) and their components | Astro pages wrapped in `StarlightPage` (`template: 'splash'`), the same markup and class names, the original's CSS with the Infima variables it reads given values | `StarlightPage` gives the header, search and footer; keeping the class names keeps the page's own CSS working. The home splash becomes Starlight's `hero` (title, tagline, Get Started). |
| pages.02 | A doc whose body starts with its own `# Heading` | Keep the body as it is; Starlight draws the `title` above it | Docusaurus 2 does not draw the front-matter title when the body starts with an H1 (it reads the H1 as the content title); Starlight always draws its title, so such a page shows two headings. `docs/example-drag.mdx` has an H1 (`# Usage`); it is not a compared state and is not fixed in this port. |
| pages.03 | Data in `customFields` of `docusaurus.config.js` (the users list) | Read it as data into a JSON file at build time | The config file requires Docusaurus packages and cannot be loaded without them. |
| pages.04 | "Last updated on 12/22/2026 by <author>" from `git log` of each file (`showLastUpdateTime`, `showLastUpdateAuthor`) | Build from the content with its history; write `lastUpdated` and the author into the front matter; override `LastUpdated` to print the author | Starlight's `lastUpdated` reads git of the port's files (a new history) and prints no author. |
| pages.05 | A React page's own `<h1>` ("Need help?") | It becomes the `title` of `StarlightPage`, which always draws the title | Otherwise the page shows two headings. The document `<title>` changes with it. |
| blog.01 | Posts `blog/YYYY-MM-DD-name.mdx` at `/blog/YYYY/MM/DD/name`, newest first, author from front matter | A content collection and `src/pages/blog/[...slug].astro` writing the same addresses | Starlight has no blog; the addresses are the links people hold. |
| blog.02 | Posts in `blog/` with the legacy front matter (`author`, `authorURL`, `authorImageURL`, `authorTitle`, `description`) | A `blog` content collection (glob loader) with a schema for these fields, written by the converter | Starlight's docs collection has no author or date; a separate collection keeps the posts out of the docs sidebar and search order. |
| blog.03 | The blog sidebar (`blogSidebarCount: 'ALL'`, "All posts") | `StarlightPage`'s `sidebar` prop with every post | |
| blog.04 | `/blog`: every post in full, newest first | A list page rendering each post | |
| blog.05 | `/blog/archive` | An archive page by year | Docusaurus 2 adds it without configuration. |
| blog.06 | `feedOptions.type: 'all'`: `/blog/rss.xml`, `/blog/atom.xml`, `/blog/feed.json` | Endpoints in `src/pages/blog/` writing the three feeds with the library and version Docusaurus uses (`feed` 4.2.2 for 2.0.1) and the same options: site title + " Blog", the newest post's date as `updated`, the date-path id, the description or the excerpt (Docusaurus's `createExcerpt`), the post's rendered HTML | Feed readers hold these addresses; Starlight writes no feed. The post HTML is the new theme's rendering. |
| pages.06 | `@docusaurus/plugin-sitemap`: `/sitemap.xml` with every route but 404, `changefreq` weekly, `priority` 0.5; a doc with `slug: /` is the route `/docs/` | An endpoint `src/pages/sitemap.xml.ts` writing the same entries with the same library (`sitemap` 7.1.1 for 2.0.1) | Starlight writes `sitemap-index.xml` and `sitemap-0.xml` (with `@astrojs/sitemap`); search consoles and `robots.txt` files point at `/sitemap.xml`. |
| blog.07 | Under each post's title: "April 25, 2019 · 6 min read" (`showReadingTime` default on: reading-time 1.5.0 on the post's Markdown, minutes rounded up, "One min read" for 1) and the author's photo linking to `authorURL` | The same line and link, the minutes from the same library and version | Both are in every post's header and in the `/blog` list (content run 51399594880). |
| pages.07 | A React page that sets no `<Layout title>` (`/help`, `/users`): its document title is the site's, "Testing Library \| Testing Library" | `head: [{ tag: 'title', content: ... }]` in `StarlightPage`'s front matter | `StarlightPage` writes its visible `title` into the document title too. |
| not-found.01 | The theme's 404 page ("Page Not Found", "We could not find what you were looking for.") | `src/content/docs/404.md` with the same text | Starlight's own 404 page says something else (planted defect `not-found-default`). |
