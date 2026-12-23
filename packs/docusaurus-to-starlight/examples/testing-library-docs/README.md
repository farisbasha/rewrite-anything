# Example: Docusaurus to Starlight (testing-library-docs)

The Testing Library docs (Docusaurus 2.0.1, `testing-library/testing-library-docs` at `1f73e6ed`, MIT) as an Astro 7 Starlight
site, captured in the same browser as the original and checked with `rwa web compare`. Pack: [packs/docusaurus-to-starlight](../..).
The contract of this folder is [docs/web-proofs.md](../../../../docs/web-proofs.md). The same port is the content proof's
([examples/api-docusaurus-to-starlight](../../../../examples/api-docusaurus-to-starlight)), with this folder's `urls.json` and
`page-facts.mjs`.

Status: hosted run [51416809785](https://github.com/farisbasha/rewrite-anything/actions/runs/51416809785), on the final port,
captured all 38 states. Its judge was cancelled by the timeout before it wrote a report
([#1080](https://github.com/farisbasha/rewrite-anything/issues/1080)), and so was the earlier run
[51400021798](https://github.com/farisbasha/rewrite-anything/actions/runs/51400021798). The phone figures below are from the
judge log of 51416809785.

| Viewport | States | Structure | Replica (budget from the noise floor) |
|---|---|---|---|
| galaxy-a22-5g | 19 | 0 of 19 | 0 of 19 (budget 0 px) |
| desktop-1280 | 19 | not judged (timeout) | not judged (timeout) |

Every state fails on the look, which is Starlight's on purpose (`known.02` in the pack's mappings).

## What is compared

The 19 states of `flow.json`, pre-registered in the pack's `proof/PREREG.md`: the home page, the docs index, a collapsed sidebar
group opened, an admonition with a title, an in-content link followed, code tabs with their default and switched, code with
languages, a heading address, a capitalised address, an address from `id`, the second sidebar, dark mode and dark mode kept
after a load, the search dialog opened and closed, a blog post, a React page and the 404 page. The original is built from its
pin by `build-original.sh` with its own lockfile. It needs no API of its own. Its Algolia search is not part of any state.

## How the port was made

`port/scripts/convert.mjs` reads the original's checkout at build time (`ORIGINAL`). It writes each doc as Starlight content with
its Docusaurus address as `slug`, converts admonitions, tabs, `npm2yarn` and links, and writes both sidebars as JSON for a route
middleware. Blog posts become a collection under Docusaurus's date addresses. The React pages (`/`, `/help`, `/users`) are Astro
pages with the original's CSS. The feeds and sitemap use the original's own libraries (`feed`, `sitemap`). Every rule is in the
pack's `mappings/`. What the first runs found and how it was fixed: `proof/PORT-LOG.md`.

## Reproduce it

```bash
npm ci && npm run build
RWA=$PWD/dist/src/cli.js packs/docusaurus-to-starlight/examples/testing-library-docs/gate.sh "$PWD/../tl-docs-work"
```

`node scripts/web-proof/check.mjs packs/docusaurus-to-starlight/examples/testing-library-docs` validates the folder. `failOn` in
`web-proof.json` stays `none`: the look differs by design.

## Licences

testing-library-docs is MIT. It is fetched at its pin and never committed. The port reuses its CSS and `createExcerpt` with that
licence ([port/LICENSE](port/LICENSE)). This folder is MIT.
