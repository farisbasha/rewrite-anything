---
when: phase=port|fix, mode=web
level: must
check: review
evidence: https://starlight.astro.build/guides/sidebar/
---
# Sidebars

Port: [convert.mjs](../examples/testing-library-docs/port/scripts/convert.mjs), [route-data.ts](../examples/testing-library-docs/port/src/route-data.ts). Upstream: Docusaurus sidebar items
(https://docusaurus.io/docs/2.x/sidebar/items), the docs plugin options (https://docusaurus.io/docs/2.x/api/plugins/@docusaurus/plugin-content-docs),
Starlight's sidebar and route data (https://starlight.astro.build/guides/sidebar/, https://starlight.astro.build/guides/route-data/).

| id | Docusaurus 2 | Astro Starlight | Why |
|---|---|---|---|
| sidebar.01 | Several sidebars in [sidebars.js](https://github.com/testing-library/testing-library-docs/blob/1f73e6ed196041116d5b924a375651c3c0344c5f/sidebars.js) (`docs`, `recipes`); a page shows the sidebar it belongs to, a page in none shows no sidebar | All sidebars as top groups of Starlight's `sidebar`, and a `routeMiddleware` that keeps the group of the current page (`hasSidebar: false` when none) and recomputes previous/next inside it | Starlight has one sidebar; without the middleware every page shows both and previous/next cross from one to the other. PORT-LOG 9. The middleware must leave alone a page that brings its own sidebar (a `StarlightPage` with `sidebar`, the blog here): PORT-LOG 18. |
| sidebar.02 | `type: 'category'` starts collapsed unless `collapsed: false` (`sidebarCollapsed` defaults to `true`); the group of the current page opens | Write `collapsed` on every group: `true` unless the category says `false` | Starlight groups start open by default; it opens the group of the current page as Docusaurus does (planted defect `sidebar-collapsed-lost`). |
| sidebar.03 | The shorthand `{ 'Getting Started': ['introduction', ...] }` | `{ label: 'Getting Started', collapsed: true, items: [...] }` | The shorthand is a category with the defaults of sidebar.02. |
| sidebar.04 | A doc id in a sidebar, its label `sidebar_label` or the title | `{ label, link: '/docs/<address>' }` with the label written out | The label of a link item is not read from the page; keep the order of the file (planted defect `sidebar-order-changed`). |
