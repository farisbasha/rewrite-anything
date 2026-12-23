---
when: phase=plan|port, mode=web
level: should
check: review
evidence: https://styled-components.com/docs/advanced#server-side-rendering
---
# Docs only: styled-components features the proved application does not use

No proved application of this pack uses these features, so no rule below has a proof run behind it. They come from the upstream
pages linked in each row; a second application that uses them should turn them into proved rules.

| id | styled-components | Tailwind CSS | Why |
|---|---|---|---|
| docs.01 | Server rendering with `ServerStyleSheet` (`sheet.collectStyles(<App />)`, `sheet.getStyleTags()`), a Next.js `_document` `getInitialProps` that does it, or a style registry with `StyleSheetManager` in the App Router | Remove the collection step and the registry; the stylesheet is a static CSS file linked in the document | Tailwind writes CSS at build time; a left-over registry renders an empty `<style>` and keeps the runtime. Source: [styled-components SSR](https://styled-components.com/docs/advanced#server-side-rendering). |
| docs.02 | Transient props (`$size`, `$inputColor`) that style but do not reach the DOM | The same prop mapped to complete classes in the component (`style.08`); never spread it onto the element | "the `$inputColor` prop is not passed to the DOM"; spreading it after the port puts an unknown attribute on the element. Source: [passed props](https://styled-components.com/docs/basics#passed-props). |
| docs.03 | `css` prop or style objects (`styled.div({ ... })`) | The same declarations as classes (`style.01`, `style.02`) | Same values, different syntax. Source: [style objects](https://styled-components.com/docs/advanced#style-objects). |
| docs.04 | A `media` helper used in components (`${media.medium} { ... }`) | Responsive variants on the original's breakpoints (`theme.08`), mobile first as the original's `min-width` queries | Tailwind's variants are `min-width` queries too; a `max-width` helper needs `max-*` variants. Source: [responsive design](https://v3.tailwindcss.com/docs/responsive-design). |
| docs.05 | Tailwind 4 instead of 3 | CSS-first config (`@theme`), colours written as `oklch()` | The rules above are for Tailwind 3.4; in 4 the config file and the colour format change (see `packs/react-web-to-expo/mappings/tailwind.md`, tw.06). |
