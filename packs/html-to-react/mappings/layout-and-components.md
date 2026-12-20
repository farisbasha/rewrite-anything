---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://github.com/muhammad-usman-web-dev/edumaster-multi-page/blob/7abac751ef8e1f95b845a60d8a53db7d021cc083/index.html
---
# Shared layout and components

Written before the port from the React documentation (https://react.dev/learn/your-first-component,
https://react.dev/reference/react-dom/client/createRoot, https://react.dev/reference/react-dom/components/title) and the
pinned sample, whose header, mobile menu and footer are copied into each of its 16 page files.

| id | HTML, CSS and JavaScript | React | Why |
|---|---|---|---|
| layout.01 | the header, the mobile menu and the footer copied into every page file | one layout component with an `<Outlet />` for the page | one copy instead of sixteen; diff the copies first, a difference between them is a prop, not noise |
| layout.02 | a page's markup between the header and the footer | one page component per file, markup kept element by element, attributes renamed (`class` to `className`, `for` to `htmlFor`, `style` strings to objects, `aria-*` and `data-*` kept) | the stylesheets select on that markup; a dropped wrapper or class changes the layout |
| layout.03 | elements are direct children of `<body>` (`header`, `.mobile-overlay`, `nav`, `main`, `footer`, scripts) | render the layout so the same elements keep the same order and parents | selectors such as `body > header` and sibling combinators depend on the order |
| layout.04 | `<title>` and `<meta name="description">` differ per file | set the title per route (React 19 `<title>` in the page component) | one shell `index.html` has one title |
| layout.05 | a script creates an element and appends it to `<body>` (a scroll-to-top button) | render it in JSX where the script put it | a missing element looks fine until the state that shows it |
| layout.06 | HTML entities and literal text (`&copy;`, `&mdash;`, `→`, line breaks inside text) | the same characters in JSX, with `{' '}` where a line break was white space | JSX drops white space at line breaks that HTML rendered as one space |
| layout.07 | a page file that links fewer stylesheets or loads fewer scripts than the others (`404.html`: no `responsive.css`, no scripts) | on that route, disable the extra stylesheet link and skip what the missing scripts did (theme attribute, icons, scroll-to-top) | the shell's stylesheets apply to every route; a 404 page with `responsive.css` lays out differently |
| layout.08 | page markup with unclosed or misnested tags | convert it with an HTML5 parser (parse5) that builds the tree the browser builds, never with regular expressions or a tag counter | the browser repairs the markup; JSX copied from the source text nests elements where the browser did not |
