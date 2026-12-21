---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://github.com/ember-learn/ember-api-docs/blob/e750dd04e0eea7641010a38b5ec0977447206228/app/templates/project-version.hbs
---
# Addon components

Written before the port from the addons' source at the versions the sample's lockfile pins (`ember-styleguide` 11.3.1,
`ember-power-select` 8.12.1, `ember-basic-dropdown` 8.11.0, `ember-cli-showdown` 9.0.1, `ember-showdown-shiki` 1.2.1;
https://github.com/ember-learn/ember-styleguide, https://ember-power-select.com/docs) and the DOM the built original renders.

| id | Ember | React | Why |
|---|---|---|---|
| addon.01 | An addon component whose CSS ships with the addon (`EsHeader`, `EsSidebar`, `EsFooter`) | Rewrite its template as JSX with the same elements and classes; load the addon's CSS as the original's build emits it | The CSS selects on those classes and that nesting. |
| addon.02 | Addon constants rendered by the component (default navigation links, footer links, inline SVG icons) | Copy the data the component renders, not a guess of it | The component's defaults apply when the application passes nothing (the sample's `links` controller property is never passed). |
| addon.03 | `PowerSelect` (trigger, search field, options list in a wormhole) | A component with the same elements, classes, ARIA attributes and keyboard handling (Enter opens, typing filters, Enter chooses) | The dropdown renders into `BasicDropdownWormhole` outside the sidebar; its position comes from the trigger. |
| addon.04 | Components that close on route change (`EsSidebar` listens to `routeDidChange`) | Close in an effect on the location | On the phone the open sidebar would stay over the next page. |
| addon.05 | Fonts and images served from the addon's `public/` | Serve the same files at the same addresses | A missing font falls back to another face and every line moves. |
| addon.06 | An addon that inserts raw SVG strings (`EsIcon` with `{{{...}}}`, a class spliced in as `class="x"xmlns`) | Parse the string as HTML (`DOMParser` with `text/html`), render the outer `<svg>` with its attributes and the rest as inner markup | Parsed as XML the spliced string is not well-formed: every icon became a 300 x 150 parser error box (port log entry 6). |
| addon.07 | A dropdown that focuses its search field after it is positioned | Position the content first (layout effect), then focus | A focus before positioning scrolls the page to the content's place at the end of `<body>` (port log entry 8). |
