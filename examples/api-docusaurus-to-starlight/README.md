# Content proof: Docusaurus to Starlight, every address of the Testing Library docs

The Testing Library docs (Docusaurus 2.0.1, `testing-library/testing-library-docs` at `1f73e6ed`) against its Astro Starlight
static build, asked every one of the 207 addresses the original's build answers
(`packs/docusaurus-to-starlight/examples/testing-library-docs/urls.json`, written by `addresses.mjs`): status, `Content-Type` and
the body. An HTML page is reduced to its facts by `page-facts.mjs` (title, headings with their ids, links with their targets,
code blocks with language and title, admonition labels, tab labels and the first selected tab, embedded frames, the sidebar as a
reader sees it on load, the rest of the text block by block); XML is compared whole (a sitemap's order sorted, a feed's post HTML
reduced to the same facts); files by hash. Both sides are plain folders served by one static host, [rig/serve.mjs](rig/serve.mjs),
so a difference comes from the files. What is compared and why: `packs/docusaurus-to-starlight/proof/PREREG.md` ("Content proof"
and amendment 1).

This folder holds only the rig. The address list, the config, the normaliser and the port are the web proof's
(`packs/docusaurus-to-starlight/examples/testing-library-docs/`), so both proofs judge the same port. Results: the pack's
`proof/README.md`.

## Reproduce it

```bash
npm ci && npm run build
scripts/api-proof/run.sh examples/api-docusaurus-to-starlight out
```

Needs Node 22, git, curl, Docker (the port's image) and outside access to GitHub and npm (the pinned original and its packages).
Planted defects: `node scripts/api-proof/mutants.mjs examples/api-docusaurus-to-starlight` (table: [rig/mutants.json](rig/mutants.json)).

## Licences

testing-library-docs is MIT; it is fetched at its pin and never committed. This folder is MIT.
