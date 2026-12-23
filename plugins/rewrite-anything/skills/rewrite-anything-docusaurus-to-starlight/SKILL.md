---
name: rewrite-anything-docusaurus-to-starlight
description: Move a Docusaurus 2 documentation site to Astro Starlight without breaking a link (doc ids and slugs to explicit slugs, .mdx links resolved, admonitions to asides, Tabs and npm2yarn to Starlight tabs, several sidebars, collapsed categories, the blog, feeds and sitemap, React pages in StarlightPage) and check every address and every page against the original. Use when asked to migrate, port or move a Docusaurus site or its docs to Starlight or Astro.
---

# rewrite-anything pack: Docusaurus to Astro Starlight

Move the content of a Docusaurus 2 site into Starlight with a converter script, keep every address and link of the original, and
port the React pages, the blog and the behaviours a reader relies on (two sidebars, collapsed categories, a one-click colour
toggle, "Last updated ... by ..."). Two proofs check it: a **content proof** asks both builds every address the original answers
and compares status, type and the facts of each page (title, headings and their ids, links, code blocks and languages, admonition
labels, tabs, sidebar entries, text); the **web proof** captures the pages in headless Chrome. Starlight keeps its own look by
design, so the web proof is expected to differ on every page: its failures are explained once in
`mappings/known-differences.md`, never waived. A page is done when its content facts match.

Status: one application, the Testing Library docs (MIT), pre-registered in `proof/PREREG.md`. The pack's status comes from the
proof ledger (`rwa ledger show docusaurus-to-starlight`), not from this file.

Requirements: Node 22.23.4 or newer (Astro 7.5), Chrome or Chromium for the web proof, the original's own lockfile. Run
`npx rewrite-anything doctor`.

## How to work

The rewrite-anything kernel (K1 to K10) applies: the proof decides, a person decides waivers. Keep the content folder (`docs/`,
`blog/`, `static/`) as it is and convert it with a script every build (`per-unit.01`): the move keeps the history, and a re-run
after an upstream change gives the same port. Don't edit the original, a tolerance or an ignore rule to get a pass (K2, K4).

If your `rwa` has the `next` command, run `rwa next`: it names the step and prints the rules of this pack for the unit you port.

## Guardrails

- Every address stays: write `slug` into every page (`addresses.01` to `addresses.03`); `trailingSlash: 'never'` when the
  original links without one (`addresses.04`).
- Resolve every `.md`/`.mdx` link the way Docusaurus does: from the file's folder, then the docs root, and a leading slash from
  the docs root, then the site root (`links.01` to `links.03`). A build that links to a `.mdx` file has a broken link.
- Admonition types Starlight lacks keep their label as the title (`:::note[info]`); a title on the opening line goes in brackets
  (`admonitions.01`, `admonitions.02`).
- Write pages without components as `.md`; only pages with tabs need MDX 3 (`mdx.01`). Turn off smartypants (`text.01`).
- Categories start collapsed in Docusaurus 2: write `collapsed` on every group (`sidebar.02`). Several sidebars need a route
  middleware (`sidebar.01`).
- Keep the colour choice in Starlight's storage key so the next page paints in it (`theme.02`).
- Keep the blog's addresses, its feeds and `/sitemap.xml` (`blog.01`, `blog.06`, `pages.06`).

## Method

1. **Inventory.** `rwa detect` names a Docusaurus site (`docusaurus`, features `blog`, `algolia-search`, `versioned-docs`,
   `i18n`). Then `checklists/pre-port.md`: addresses, links, admonitions, tabs, sidebars, React pages.
2. **Build the original once** from its pin with its history and its lockfile (`examples/testing-library-docs/build-original.sh`).
   Capture it twice (noise floor) and list its addresses (`examples/testing-library-docs/addresses.mjs`).
3. **Scaffold** an Astro Starlight site; copy the converter, the route middleware and the overrides from
   `examples/testing-library-docs/port/` (`snippets/README.md`).
4. **Port** in this order: addresses and links (`mappings/addresses.md`), content (`mappings/content.md`), sidebars
   (`mappings/sidebar.md`), theme behaviours (`mappings/theme.md`), React pages, blog, feeds, sitemap (`mappings/pages.md`).
5. **Check loop.** Run the content proof (`examples/api-docusaurus-to-starlight`, `node page-facts.mjs --file <page.html>` to read
   what it compares) and the web proof; fix one cause per iteration (`checklists/per-unit.md`).
6. **Report.** Keep both reports with the port; list what the proofs do not cover (`checklists/done-when.md`).

## Rules in this pack

Ids are short; the full id is `docusaurus-to-starlight/<id>`. Cite them in your mapping rows. Every file below starts with front
matter (`when`, `level`, `check`, `evidence`) and every rule has an id; see `docs/rules/STYLE.md`.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (6) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (8) |
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (4) |
| [mappings/addresses.md](mappings/addresses.md) | port, fix | addresses, links, heading ids | `addresses.*` (4), `links.*` (5) |
| [mappings/content.md](mappings/content.md) | port, fix | admonitions, tabs, npm2yarn, MDX, text, code | `admonitions.*` (3), `tabs.*` (2), `npm2yarn.*` (1), `mdx.*` (1), `text.*` (1), `html.*` (1), `code.*` (4) |
| [mappings/sidebar.md](mappings/sidebar.md) | port, fix | sidebars | `sidebar.*` (4) |
| [mappings/theme.md](mappings/theme.md) | port, fix | colour mode, brand, navbar, footer, search | `theme.*` (4), `nav.*` (2), `search.*` (3) |
| [mappings/pages.md](mappings/pages.md) | port, fix | React pages, last update, blog, feeds, sitemap, 404 | `pages.*` (7), `blog.*` (7), `not-found.*` (1) |
| [mappings/known-differences.md](mappings/known-differences.md) | prove, signoff | what Starlight draws differently by design | `known.*` (5) |
| [mappings/not-exercised.md](mappings/not-exercised.md) | plan | versions, i18n, custom ids, partials, swizzling (*docs only*) | `versions.*` (1), `i18n.*` (1), `ids.*` (1), `partials.*` (1), `swizzle.*` (1) |
