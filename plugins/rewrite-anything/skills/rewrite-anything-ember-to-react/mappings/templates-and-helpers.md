---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://github.com/ember-learn/ember-api-docs/blob/e750dd04e0eea7641010a38b5ec0977447206228/app/templates/project-version/classes/class.hbs
---
# Templates, helpers and components

Written before the port from the Ember guides (https://guides.emberjs.com/release/components/, https://guides.emberjs.com/release/components/helper-functions/)
and the sample's [templates](https://github.com/ember-learn/ember-api-docs/blob/e750dd04e0eea7641010a38b5ec0977447206228/app/templates), [components](https://github.com/ember-learn/ember-api-docs/blob/e750dd04e0eea7641010a38b5ec0977447206228/app/components) and [helpers](https://github.com/ember-learn/ember-api-docs/blob/e750dd04e0eea7641010a38b5ec0977447206228/app/helpers).

| id | Ember | React | Why |
|---|---|---|---|
| tpl.01 | `{{#if}}`, `{{#unless}}`, `{{#each}}` with `{{else}}` | `&&`, `? :` and `.map`; an empty list renders the `else` block | Handlebars treats an empty array as false in `{{#if}}`; JavaScript does not: write `list.length > 0`. |
| tpl.02 | A custom helper (`eq`, `github-link`, `version-lt`) | A plain function with the same arguments and the same body | Helpers are pure; keep their quirks (string compare, `parseInt`). |
| tpl.03 | Truth helpers `and`, `or`, `not`, `not-eq`, `gt` | The same logic with Handlebars truthiness (empty array and empty string are false) | `(and @model.file @model.line)` is false for an empty list too. |
| tpl.04 | `{{join ", " (map-by "name" @field.params)}}`, `{{concat}}`, `(array a b)`, `(hash ...)` | `.map(p => p.name).join(', ')`, template strings, arrays, objects | Same text, so the same layout. |
| tpl.05 | Whitespace between elements and text in `.hbs` | Reproduce the spaces the template leaves between inline elements (`{" "}`), and none where it leaves none | JSX drops line breaks between elements; an inline space changes the width of a line and the pixels. |
| tpl.06 | `{{yield (hash sections=...)}}` of a classic component | A component that takes a render function (`children(sections)`) and renders its wrapper element | The wrapper `<div>` of the yielding component is in the DOM; keep it. |
| tpl.07 | A classic component (`.hbs` + `.js` extending `@glimmer/component`) | A function component; getters become values computed in the body | One render per change, no lifecycle hooks needed. |
| tpl.08 | `{{svg-jar "pen"}}` (`ember-svg-jar` inlines the SVG file) | Inline the same SVG markup | An `<img>` is another element and does not take `currentColor`. |
| tpl.09 | `<MarkdownToHtml @markdown=...>` (`ember-cli-showdown`, `{{this.html}}` in a `<div>`) | A component rendering `<div dangerouslySetInnerHTML>` of the same converter, with the same options and extensions | Another Markdown library writes other HTML; the wrapper `<div>` is part of the layout. |
| tpl.10 | An initializer that waits (`deferReadiness`) for async setup (Shiki) | Await the same setup before `createRoot(...).render` | Rendering first shows unhighlighted code, then reflows. |
| tpl.11 | A run of static text with its spaces (`Inherited from `, `<input> Inherited`) | One JSX string per run (`{'Inherited from '}`, `` {` ${label} `} ``); a dynamic value is its own node, as `{{...}}` is | Glimmer makes one text node of a static run; `Inherited from{' '}` makes two, and the structure check measures the label 5 dp narrower (port log entry 5). |
| tpl.12 | A Markdown converter whose output is inserted as HTML (`{{this.html}}` with `htmlSafe`) | Pass the converter's output through DOMPurify before `dangerouslySetInnerHTML`, keep the converter's version | showdown 2.1.0, the original's version, has an open cross-site scripting advisory and no fixed release; the sanitiser keeps the HTML the proof compares (port log entry 12). |
