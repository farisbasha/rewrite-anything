# Example: Gatsby to Astro (lumen)

The lumen blog starter (Gatsby 5.14.6, MIT, `alxshelepenok/lumen` at `e112818`, its last Gatsby commit) moved to Astro as a static
site, checked page by page in the same browser. Pack: [packs/gatsby-to-astro](../..). Pre-registration:
[proof/PREREG.md](../../proof/PREREG.md). The contract of this folder is [docs/web-proofs.md](../../../../docs/web-proofs.md).

Status: experimental. The port is in [port/](port) (Astro 7.5, the original's React components with the theme switch as the only
island). Hosted run [51279064711](https://github.com/farisbasha/rewrite-anything/actions/runs/51279064711): **3 of 34** results
pass all three checks (structure 10 of 34, pixels 25 of 34, console 34 of 34); the two known differences behind it, GatsbyImage's
markup and the re-encoded photographs, are in [proof/README.md](../../proof/README.md). Planted defects:
[proof/DEFECTS.md](../../proof/DEFECTS.md) (9 of 10 caught by a comparator, 1 by the capture stopping, none missed). The API proof of every address
([examples/api-gatsby-to-astro](../../../../examples/api-gatsby-to-astro), pre-registration amendment 2) answers 2 of 103 on the
branch (the image addresses, the manifest and icons, the pages that name them, the feed). The ledger decides
(`rwa ledger show gatsby-to-astro`).

## What is compared

The 17 states of `flow.json` (the 16 of `gatsby-to-nextjs`'s file and, since the pre-registration's amendment 1, the post
scrolled to its end) on a phone (Galaxy A22 5G profile) and a desktop (1280 x 900),
each by structure, pixels (budget = the original's noise floor) and console: the index and its second page, navigation by the
pagination, a title and a tag, posts with and without tags, the two pages with remark images, the tag and category lists and pages,
the 404 page, the theme switch with its choice kept across a full page load, and the end of a post (date, tags, author).

## Reproduce it

```bash
npm ci && npm run build
RWA=$PWD/dist/src/cli.js packs/gatsby-to-astro/examples/lumen/gate.sh /tmp/lumen-astro-work
```

`mutants.sh <workdir>` runs the ten planted defects of the pre-registration the same way, after the unchanged port (its first
row), so a defect counts only by the failures it adds.

Build on Linux (Node 22.23.4 or newer, which Astro 7.5 needs): the dates are formatted in the build's time zone (the hosted runners use UTC) and sharp writes other image bytes on
macOS.
