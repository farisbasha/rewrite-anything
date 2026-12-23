---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://docusaurus.io/docs/2.x/versioning
---
# Not exercised by the sample (docs only)

Rows here come from the Docusaurus 2 and Starlight documentation only; the sample (Testing Library docs) has none of these.

| id | Docusaurus 2 | Astro Starlight | Why |
|---|---|---|---|
| versions.01 | Versioned docs (`versions.json`, `versioned_docs/version-x/`, `/docs/x/...` addresses) (https://docusaurus.io/docs/2.x/versioning) | No built-in versions: keep each version's pages under its own `slug` prefix and a sidebar group per version, or a community plugin | *docs only*. Every versioned address is a link someone holds. |
| i18n.01 | `i18n/<locale>/docusaurus-plugin-content-docs/current/...` (https://docusaurus.io/docs/2.x/i18n/tutorial) | Starlight `locales` with `src/content/docs/<locale>/...` (https://starlight.astro.build/guides/i18n/) | *docs only*. Docusaurus puts the default locale at the root, as Starlight's `root` locale does. |
| ids.01 | Custom heading ids `## Title {#custom-id}` | A remark or rehype plugin that reads `{#id}`; Starlight does not | *docs only*. |
| partials.01 | MDX partials (`_file.mdx` imported into pages) | Import them in `.mdx` pages; files starting with `_` are not pages in either | *docs only*. |
| swizzle.01 | Swizzled theme components (`src/theme/*`) | Starlight component overrides (https://starlight.astro.build/guides/overriding-components/) | *docs only*: decide per component whether it carries behaviour (port it) or look (drop it). |
