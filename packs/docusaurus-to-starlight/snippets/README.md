# Snippets

The converter and the overrides of the sample port are the snippets of this pack; copy them from
`examples/testing-library-docs/port/` and adjust:

- `scripts/convert.mjs`: Docusaurus docs, sidebars and blog to Starlight content (addresses, links, admonitions, tabs, npm2yarn,
  MDX fixes). Rule ids in its comments.
- `src/route-data.ts`: one sidebar per page from several Docusaurus sidebars (`sidebar.01`).
- `src/components/ThemeToggle.astro`: a one-click light/dark button that keeps Starlight's storage key (`theme.01`, `theme.02`).
- `src/components/LastUpdated.astro`: "Last updated on ... by ..." (`pages.04`).
