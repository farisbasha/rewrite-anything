---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://github.com/quantizor/markdown-to-jsx
---
# React-only libraries

Written before the port from the libraries' packages at the sample's locked versions (`markdown-to-jsx` 9.7.9, `react-paginate`
8.3.0, from the original's `package-lock.json`) and a local check of the Markdown output on this proof's data.

| id | React | Svelte | Why |
|---|---|---|---|
| lib.01 | `<Markdown options={{ forceBlock: true }}>{text}</Markdown>` (`markdown-to-jsx`) | `{@html compiler(text, { forceBlock: true })}` from `markdown-to-jsx/html` at the same version | The same parser writes the same HTML. On this proof's 13 texts the two entries gave the same markup except two attributes the React entry adds: `start="1"` on an `<ol>` and `class=""` on a code block's `<code>` (neither changes the page). A different Markdown library writes different HTML. |
| lib.02 | `<ReactPaginate>` with class name props | The same markup written in Svelte from the library's source: `<ul>` with `role="navigation"` and `aria-label="Pagination"`, a previous item, one item per page (and break items), a next item, the given class names, `aria-label`, `aria-current` and `tabindex` as the library sets them | There is no Svelte twin; the structure check compares roles and names. |
| lib.03 | Library state (`react-paginate`'s own selected page) | A `$state` in the Svelte component, with the same reset rules (the component is recreated when the list remounts) | The original keeps the page inside the library: when the list remounts the page goes back to 1. |
