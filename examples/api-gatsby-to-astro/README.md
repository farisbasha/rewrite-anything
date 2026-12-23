# API proof: Gatsby to Astro, every address of the lumen blog

First line until a hosted run on `main` exists: hosted run on the branch
[51341646965](https://github.com/farisbasha/rewrite-anything/actions/runs/51341646965), **103 of 103, pass** (noise floor 0 of 103,
no waiver). Planted defects: 8 of 8 caught, the registered miss missed (`packs/gatsby-to-astro/proof/DEFECTS.md`). The port keeps
the original's image, icon and manifest addresses with the same bytes (built on Linux; gatsby-to-nextjs found that macOS writes other image bytes) and writes
the feed with gatsby-plugin-feed's library (`packs/gatsby-to-astro/proof/README.md`, "API proof").

The lumen blog starter (Gatsby 5.14.6, `e112818`) against its Astro 7.5 static build, asked every one of the 103 addresses the
original answers (`packs/gatsby-to-astro/examples/lumen/urls.json`, the list of `gatsby-to-nextjs` for the same original): status,
`Content-Type` and the body (HTML reduced to its facts by `page-facts.mjs`, the feed and the sitemaps whole minus the three
build-to-build differences the pre-registration declares, images by hash). Both sides are plain folders served by one static host,
[rig/serve.mjs](rig/serve.mjs), so a difference comes from the files. What is compared and why:
`packs/gatsby-to-astro/proof/PREREG.md`, amendment 2.

This folder holds only the rig. The address list, the config, the normaliser and the port are the web proof's
(`packs/gatsby-to-astro/examples/lumen/`), so both proofs judge the same port.

## Reproduce it

```bash
npm ci && npm run build
scripts/api-proof/run.sh examples/api-gatsby-to-astro out
```

Needs Node 22, git, curl, Docker (the port's image) and outside access to GitHub and npm (the pinned original and its packages).
Planted defects: `node scripts/api-proof/mutants.mjs examples/api-gatsby-to-astro` (table: [rig/mutants.json](rig/mutants.json)).

## Licences

lumen is MIT; it is fetched at its pin and never committed. This folder is MIT.
