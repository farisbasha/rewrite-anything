---
when: phase=prove|signoff, mode=web
level: should
check: review
evidence: https://starlight.astro.build/guides/pages/
---
# Known differences: what Starlight draws differently by design

What the proofs of the sample show on purpose, each with the evidence that it comes from Starlight or its Markdown pipeline and
not from a port mistake. None is waived: each stays a failing result in the report it shows in. The content proof's numbers are
in `proof/README.md`; the web proof's in `examples/testing-library-docs/README.md`.

| id | Docusaurus 2 | Astro Starlight | Why |
|---|---|---|---|
| known.01 | A page's heading is whatever the page draws: the home page has an `<h2>` "Testing Library" and no `<h1>`; `/blog` has no heading; `/blog/archive` has its `<h1>` in a hero outside `<main>` | `StarlightPage` and the splash hero draw the page title as `<h1 id="_top">` inside `<main>` | Starlight's page frame (https://starlight.astro.build/guides/pages/): the title is required and its `PageTitle` and `Hero` components draw it. The port keeps both on purpose: overriding them to hide the title would drop the one heading Starlight's layout and search rely on, to match a page that has none. Content proof: `/`, `/blog`, `/blog/archive` differ in the "title" fact. |
| known.02 | Infima's navbar, sidebar, table of contents, typography, colours, admonition boxes and tab strip | Starlight's own: header with search and theme control, sidebar, "On this page", asides, tabs, Expressive Code frames | The look is Starlight's by design (the pack keeps it, `theme.*` carry the behaviours). Web proof: every state differs in structure and pixels. |
| known.03 | A code block keeps its leading and trailing blank lines | Expressive Code removes them (`@expressive-code/core` 0.44.4, `ExpressiveCodeBlock`: empty first and last lines are dropped, trailing spaces trimmed) | No option turns this off. Content proof: `/docs/nightwatch-testing-library/intro`, one block ending in two blank lines. |
| known.04 | MDX 1 (remark-parse 8) reads `get[All]By*, query[All]By*` as emphasis around `, query[All]By` and drops the two asterisks | Astro's Markdown is CommonMark (micromark): the asterisks are not emphasis there and stay | A parser difference: the original shows italics where the author meant asterisks. Content proof: `/docs/testcafe-testing-library/intro`. The port keeps CommonMark's reading. |
| known.05 | `/search`: Algolia's search page with the "Search by Algolia" logo link | `/search` opens Starlight's Pagefind dialog; no Algolia | The search provider changes with the port (`search.01`, `search.03`). Content proof: `/search`. |
