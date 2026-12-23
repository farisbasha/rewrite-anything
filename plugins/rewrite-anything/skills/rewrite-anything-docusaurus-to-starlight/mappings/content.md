---
when: phase=port|fix, mode=web
level: must
check: review
evidence: https://starlight.astro.build/components/asides/
---
# Content: admonitions, tabs, npm2yarn, MDX

Port: [convert.mjs](../examples/testing-library-docs/port/scripts/convert.mjs). Upstream: Docusaurus admonitions and tabs
(https://docusaurus.io/docs/2.x/markdown-features/admonitions, https://docusaurus.io/docs/2.x/markdown-features/tabs),
Starlight asides and tabs (https://starlight.astro.build/components/asides/, https://starlight.astro.build/components/tabs/).

| id | Docusaurus 2 | Astro Starlight | Why |
|---|---|---|---|
| admonitions.01 | Types `note`, `tip`, `info`, `caution`, `danger`; the label a reader sees is the type name | `note`, `tip`, `caution`, `danger` as they are; `info` becomes `:::note[info]` | An unknown type is not an aside in Starlight; mapping `info` to `note` without a title changes the label a reader sees (planted defect `admonition-type-lost`). PORT-LOG 5. |
| admonitions.03 | The legacy aliases of Docusaurus 2.0.1 (`theme/Admonition`): `warning` is drawn as *danger*, `important` as *info*, `success` as *tip*, `secondary` as *note* | `:::danger`, `:::note[info]`, `:::tip`, `:::note` | `:::warning` reads like Starlight's caution, but the original draws a red danger box labelled "danger" (content run 51399594880, `/docs/react-testing-library/api`). Docusaurus 3 drops these aliases except `warning`. |
| admonitions.02 | A title on the opening line: `:::caution End of life` | `:::caution[End of life]` | Starlight reads a title only in brackets; the words after the type would otherwise be lost (planted defect `admonition-title-lost`). Indented admonitions inside a list item keep their indentation. |
| tabs.01 | `import Tabs from '@theme/Tabs'`, `<Tabs values={[{label, value}]} groupId="g">`, `<TabItem value="v">` | `import { Tabs, TabItem } from '@astrojs/starlight/components'`, `<Tabs syncKey="g">`, `<TabItem label="Label">` (the label from `values`) | Starlight's `TabItem` carries its own label; `groupId` becomes `syncKey` so choosing a tab once chooses it on every page. The page must be `.mdx`. PORT-LOG 6. |
| tabs.02 | `defaultValue` opens that tab first | Starlight opens the first `TabItem`: put the default one first, or keep the order when `defaultValue` is already first (all of this site) | Reordering changes the order a reader sees; check which matters (planted defect `tab-default-changed` cannot show here). |
| npm2yarn.01 | ````bash npm2yarn```` with `@docusaurus/remark-plugin-npm2yarn` (`sync: true`): npm and Yarn tabs | Write the tabs: `<Tabs syncKey="npm2yarn">` with `<TabItem label="npm">` and `<TabItem label="Yarn">`, the Yarn command from `npm-to-yarn` at the version the original's lockfile holds (1.0.1 here) | Starlight has no npm2yarn; the plugin's labels are "npm" and "Yarn", and its `sync` is a shared group. Convert `.md`-only pages to `.mdx` when they get tabs. PORT-LOG 7. |
| mdx.01 | MDX 1 (Docusaurus 2) reads HTML comments and bare `{` `}` in prose | Write pages without components as `.md` (raw HTML, comments and braces are safe); in `.mdx` pages escape `{` `}` in prose and turn `<!-- -->` into `{/* */}` | Astro's MDX is MDX 3: a comment or a stray brace stops the build. 90 of 114 pages here need no MDX at all. PORT-LOG 8. |
| html.01 | JSX attributes on raw HTML in MDX: `style={{marginLeft: 36}}` | CSS text in Markdown: `style="margin-left: 36px"` | In a `.md` page the JSX object would be written out as text. |
| text.01 | MDX 1 keeps the text as written: straight quotes, `--`, `...` | `markdown: { smartypants: false }` in `astro.config.mjs` | Astro's Markdown turns them into typographic quotes and dashes by default (`markdown.smartypants`, default `true`, https://docs.astro.build/en/reference/configuration-reference/); every quoted phrase of the docs would change. |
| code.01 | Code fences with a language (`js`, `jsx`, `ts`, `html`, `bash`, `diff`) and `title="..."` | Keep them as they are: Expressive Code reads the same language and `title` | A lost language loses the highlighting (planted defect `code-language-lost`). A language Expressive Code lacks (`reason` here) falls back to plain text with a warning (PORT-LOG 15). |
| code.02 | A block whose first line is a file-name comment (`// src/__tests__/example.test.js`): Docusaurus shows the line as code | `expressiveCode: { frames: { extractFileNameFromCode: false } }` | Expressive Code moves such a line into the block's title by default and removes it from the code (8 pages here, content run 51399594880). |
| code.03 | ```` ```diff ```` blocks with `+`/`-` lines, shown as written | `expressiveCode: { textMarkers: false }` when the site marks no lines (no `{1,3}` metas, no `highlight-next-line` comments) | Expressive Code's text markers take the `+`/`-` out of the code (drawn as markers) and remove the block's common indentation (5 pages here). A site that marks lines needs another way: keep the plugin and accept the difference, or convert its markers. |
| code.04 | A tab in a code block: MDX 1 (remark-parse 8) expands it to four columns | `expressiveCode: { tabWidth: 4 }` | Expressive Code's default replaces each tab by two spaces (`tabWidth: 2`). |
