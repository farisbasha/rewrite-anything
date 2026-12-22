# Example: Gatsby to Astro (lumen)

The lumen blog starter (Gatsby 5.14.6, MIT, `alxshelepenok/lumen` at `e112818`, its last Gatsby commit) moved to Astro as a static
site, checked page by page in the same browser. Pack: [packs/gatsby-to-astro](../..). Pre-registration:
[proof/PREREG.md](../../proof/PREREG.md). The contract of this folder is [docs/web-proofs.md](../../../../docs/web-proofs.md).

Status: pre-registered, the port is not written yet. The ledger decides (`rwa ledger show gatsby-to-astro`).

## What is compared

The 16 states of `flow.json` (the same file as `gatsby-to-nextjs`) on a phone (Galaxy A22 5G profile) and a desktop (1280 x 900),
each by structure, pixels (budget = the original's noise floor) and console: the index and its second page, navigation by the
pagination, a title and a tag, posts with and without tags, the two pages with remark images, the tag and category lists and pages,
the 404 page, and the theme switch with its choice kept across a full page load.

## Reproduce it

```bash
npm ci && npm run build
RWA=$PWD/dist/src/cli.js packs/gatsby-to-astro/examples/lumen/gate.sh /tmp/lumen-astro-work
```

Build on Linux: the dates are formatted in the build's time zone (the hosted runners use UTC) and sharp writes other image bytes on
macOS.
