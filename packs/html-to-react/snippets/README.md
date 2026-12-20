# Snippets

- [html-to-jsx.mjs](html-to-jsx.mjs): prints the JSX of one element of a page file (default `<main>`), parsed with parse5 as the
  browser parses it, links and asset paths made absolute for the page's folder, attributes renamed for React, white space kept
  where HTML renders it, `<i data-lucide>` turned into `<Icon>`. Use it at step 5 of SKILL.md for each page file, then add the
  behaviour by hand (`scripts-to-state.md`, `forms.md`). `node html-to-jsx.mjs <site-root> pages/about.html main`; needs
  `npm i -D parse5`.
