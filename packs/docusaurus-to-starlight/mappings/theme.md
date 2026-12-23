---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://starlight.astro.build/guides/overriding-components/
---
# Theme, colour mode, header and footer

Starlight keeps its own look; these rows carry over the parts of the Docusaurus theme a reader relies on. Port:
[astro.config.mjs](../examples/testing-library-docs/port/astro.config.mjs), [src/components/](../examples/testing-library-docs/port/src/components/), [src/styles/custom.css](../examples/testing-library-docs/port/src/styles/custom.css).
Upstream: Starlight overrides and CSS (https://starlight.astro.build/guides/overriding-components/,
https://starlight.astro.build/guides/css-and-tailwind/).

| id | Docusaurus 2 | Astro Starlight | Why |
|---|---|---|---|
| theme.01 | One navbar button switches light and dark (`colorMode.disableSwitch: false`), title "Switch between dark and light mode (currently light mode)" | Override `ThemeSelect` with a button that sets `data-theme` on `<html>` and keeps the same title | Starlight's select has three options (Dark, Light, Auto); a test, a screen reader script or a reader's habit that clicks the toggle finds a select. PORT-LOG 11. |
| theme.02 | The choice is stored in `localStorage` (`theme`) and read before the next page paints | Store it under Starlight's key `starlight-theme`: Starlight's inline ThemeProvider script reads it before the first paint | Writing another key (or none) shows the next page in the default mode (planted defect `theme-not-kept`). Docusaurus's own key is not carried over: a returning reader's stored choice starts from Starlight's default once. |
| theme.03 | Brand colours per mode in [src/css/custom.css](https://github.com/testing-library/testing-library-docs/blob/1f73e6ed196041116d5b924a375651c3c0344c5f/src/css/custom.css): `--ifm-color-primary` / `--ifm-link-color` `#1554b7` (light), `#7fa8f1` (dark) | `--sl-color-accent` and `--sl-color-text-accent` per `[data-theme]` in a `customCss` file | Starlight's link and button colour come from these two variables; Infima's variables do nothing in Starlight. |
| theme.04 | `stylesheets` (Google Fonts) and `body { font-family: Source Sans Pro }`, `code, pre { font-family: IBM Plex Mono }` | The stylesheet as a `head` link; `--sl-font` and `--sl-font-mono` | Starlight sets its fonts through these variables; a `body` rule loses to them. |
| nav.01 | `themeConfig.navbar.items` (Docs, Examples, Help, Blog) | Override `SocialIcons` (or `Header`) to draw the items | Starlight's header has the title, search, social icons and theme switch only; the links would be lost. |
| nav.02 | `themeConfig.footer`: link columns, logo, copyright, in a `<footer>` element | Override `Footer`: render Starlight's default footer (`@astrojs/starlight/components/Footer.astro`), then the columns in a `<footer>` element | Starlight's footer holds the edit link, last update and previous/next; the site footer's links would be lost. Starlight puts the `Footer` slot inside `<main>`: without the `<footer>` element, the site's links read as part of every page (content run 51399594880). |
| search.02 | `@docusaurus/theme-search-algolia` writes `/opensearch.xml` (browsers offer the site's search from the address bar) | The same document from an endpoint, filled with the site's title, favicon and search page | Without it the browser's site search entry breaks. |
| search.03 | The Algolia search page `/search?q=...` | A `/search` page in `StarlightPage` that opens Starlight's search dialog with the address's query | The OpenSearch template and old links name this address. |
| search.01 | `themeConfig.algolia` (DocSearch, an online index) | Starlight's Pagefind, built from the pages at build time | Both open a dialog from the header; results differ (Algolia's crawler versus Pagefind's index of the build). The DocSearch keys are dropped. |
