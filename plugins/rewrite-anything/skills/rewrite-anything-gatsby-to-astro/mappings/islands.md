---
when: phase=port|fix, mode=app
level: must
check: review
evidence: packs/gatsby-to-astro/proof/PORT-LOG.md (entries 2, 3, 18); packs/gatsby-to-astro/examples/lumen/port/src/components/group-list/group-list.tsx; packs/gatsby-to-astro/examples/lumen/port/src/components/sidebar-author/SidebarAuthor.astro; https://docs.astro.build/en/guides/framework-components/ ("passing functions to hydrated components is not supported"); https://docs.astro.build/en/reference/directives-reference/ ("If no `client:*` directive is provided, its HTML is rendered onto the page without JavaScript"; client:load "Loads and hydrates the component JavaScript immediately on page load"; client:visible "once the component has entered the user's viewport"); https://docs.astro.build/en/guides/migrate-to-astro/from-gatsby/ ("you can use existing React components in your Astro files")
---
# React components: static HTML or islands

Gatsby hydrates the whole page. Astro renders a React component to HTML and ships its JavaScript only when the component is given
a `client:` directive. Keep the original's components (`@astrojs/react`) and decide per component.

| id | Gatsby | Astro | Why |
|---|---|---|---|
| islands.01 | A component with no state, effect or event handler | Render it from the `.astro` file with no directive | It is HTML on both sides; no JavaScript is needed. |
| islands.02 | A component with state, effects or handlers that the visitor sees at once (a theme switch, a menu button) | `client:load` | Without a directive its handlers never run: the button is drawn and does nothing. |
| islands.03 | An interactive component below the fold (comments, a map) | `client:visible` | It hydrates when scrolled into view, as the visitor reaches it. |
| islands.04 | A component that renders only after hydration (`useEffect` sets a "mounted" flag) | Keep the flag and use `client:load`; `client:only="react"` only when it cannot render on the server at all | The original's first HTML lacks the element; matching that HTML keeps the first paint the same. |
| islands.05 | `wrapRootElement` with a context provider around every page | Each island that needs the state reads it itself (a small module store or `localStorage`); see Astro's recipe "Share state between islands" | Each island is hydrated on its own; a provider written in the `.astro` layout around them is not hydrated with them. |
| islands.06 | Props of a hydrated component, callbacks included | Plain values only (objects, arrays, strings, numbers, `Date`, `Map`, `Set`, `URL`); move callbacks into the island | Astro does not support passing functions to hydrated components. |
| islands.07 | An interactive component rendered inside a static one (lumen's theme switch inside `SidebarAuthor` and `Post`) | Turn the static parent into an `.astro` component and give the child its directive there | A directive on a component rendered inside a React tree is not possible: only the top-level component in an `.astro` file hydrates. |
| islands.08 | JSX that writes words and values side by side (`{tag.fieldValue} ({tag.totalCount})`): React writes one text node per piece, `<!-- -->` between them | Keep that JSX in a React component (rendered with no directive) instead of rewriting it into the `.astro` template | An Astro template writes the same words as one text node. Chrome lays out each text node on its own and adds their widths, so the line ends a fraction of a pixel elsewhere and its last glyphs are drawn at another subpixel offset: lumen's tag list was 1/64 px narrower per link and 9 px of the counts differed on the desktop (run 51205082803). |
