# Proof

One application, the lumen blog starter (Gatsby 5.14.6) at `e112818`, moved to Astro as a static site. Pre-registered in
[PREREG.md](PREREG.md): the pages by the web proof ([examples/lumen](../examples/lumen)) and, since amendment 2, every address by
the API proof ([examples/api-gatsby-to-astro](../../../examples/api-gatsby-to-astro)).

Status: experimental until the ledger runs on `main` (`rwa ledger show gatsby-to-astro`).

## Result (hosted run [51279064711](https://github.com/farisbasha/rewrite-anything/actions/runs/51279064711), 23 Dec 2026: 3 of 34, fail)

Web proof on hosted runners from the branch `astro-2-constrained` (`302d22e`), Astro 7.5.3, Chrome 159, Node 22.24.0, `failOn: none`
for the report; the criteria of PREREG.md with its amendment 1 (17 states, a state at the end of the post), no waiver, no ignore
rule, pixel budget = the original's noise floor, 0 px. Report: [results/proof-report.v0.json](results/proof-report.v0.json), how it
got there: [PORT-LOG.md](PORT-LOG.md).

| Check | Phone | Desktop | All |
|---|---|---|---|
| Structure | 5 of 17 | 5 of 17 | 10 of 34 |
| Pixels (budget 0 px) | 13 of 17 | 12 of 17 | 25 of 34 |
| Console | 17 of 17 | 17 of 17 | 34 of 34 |
| **All three** | 1 of 17 | 2 of 17 | **3 of 34** |

Passing all three: `post-footer` on both viewports and `post-no-tags` on the desktop. Every other result fails for one of the two
known differences below: the avatar markup (structure, the 12 states with the sidebar on both viewports, 24 results) and the
markdown photograph (pixels, inside the photograph only: 1 to 29 px on 5 desktop results, 970 to 6,796 px on 4 phone results).
The earlier 9 px of the desktop tag list are gone (PORT-LOG.md, entry 18). Planted web defects ([DEFECTS.md](DEFECTS.md), run
[51279071063](https://github.com/farisbasha/rewrite-anything/actions/runs/51279071063)): 9 of 10 caught by a comparator, 1 by the
capture stopping, none missed. The pack stays experimental: `verified` needs both proofs (PREREG.md, amendment 2).

Earlier: run [51205082803](https://github.com/farisbasha/rewrite-anything/actions/runs/51205082803) (16 states), 0 of 32: structure
8, pixels 21, console 32.

## API proof (hosted run [51341646965](https://github.com/farisbasha/rewrite-anything/actions/runs/51341646965), 23 Dec 2026: 103 of 103, pass)

Branch `astro/api-faithful` (`ffa0023`), the 103 addresses of PREREG.md amendment 2, `failOn: any`; noise floor 0 of 103 (the
original against itself), no waiver, no ignore rule. Report: [examples/api-gatsby-to-astro/results](../../../examples/api-gatsby-to-astro/results).
Every page, the feed, both sitemaps, the manifest, the favicon, the 8 icons and the 35 resized images answer as the original's.

What it took (PORT-LOG.md, entries 21 to 23): Gatsby's image files made at Gatsby's addresses by Gatsby's own pipeline on the
original's sharp 0.32.6 (images.10 to images.12), gatsby-remark-images' HTML and GatsbyImage's server markup written as the plugins
wrote them, gatsby-plugin-manifest's icons and manifest (images.13), and the feed built with gatsby-plugin-feed's library `rss` 1.2.2
(plugins.02). The image bytes match when the port is built on Linux, as the proof builds it; built on macOS the same sharp writes
other bytes.

Earlier: ledger run from `main` [51323877167](https://github.com/farisbasha/rewrite-anything/actions/runs/51323877167) and branch run
[51317863087](https://github.com/farisbasha/rewrite-anything/actions/runs/51317863087), 2 of 103 (astro:assets: 45 addresses
answered 404, the 53 pages and the feed differed); branch runs on the way: 88 of 103
([51331640414](https://github.com/farisbasha/rewrite-anything/actions/runs/51331640414)), 102 of 103
([51334377539](https://github.com/farisbasha/rewrite-anything/actions/runs/51334377539)), 103 of 103
([51336009225](https://github.com/farisbasha/rewrite-anything/actions/runs/51336009225)).

## Known difference: GatsbyImage's markup (rule images.07)

`<GatsbyImage>` writes a sizer image, a placeholder box, the image and a `<noscript>` copy of the `<picture>` with Gatsby's
image addresses. The structure check reads that copy as the text of the avatar's link and counts the sizer as a second image, so
every page with the sidebar fails (24 results: 12 states, both viewports). astro:assets writes one `<picture>`. Matching the original means writing
gatsby-plugin-image's markup and addresses by hand, which is not a port to astro:assets; the port keeps the component's class on
the wrapper, so the avatar draws the same: the pixel check passes 22 of those 24 results; the other two differ inside the
photograph of the two pages on the desktop. With the judge change of PR #971 (link names from `alt`, never from `<noscript>`;
run [51276172993](https://github.com/farisbasha/rewrite-anything/actions/runs/51276172993)) the link findings go, but the sizer
image still counts and the same 24 results fail.

## Known difference: re-encoded photographs (rule images.09)

The port gives each markdown image gatsby-remark-images' widths, `sizes`, quality and box ratio (taken from lumen's `maxWidth: 960`
and gatsby-plugin-sharp's source), so both sides draw a file of the same width in a box of the same size (equal to 1/64 px in the
element trees). The WebP inside is encoded by another sharp and libvips than gatsby-plugin-sharp 5.14's (sharp 0.32.6), so pixels
inside the photograph still differ: 1 to 29 px on the desktop, 970 to 6,796 px on the phone (which draws the 1440 file at 2.8x).
Matching them would mean shipping Gatsby's image files or its sharp version, which is not a port to astro:assets.

## Not covered

- MDX, `GATSBY_` environment variables and client-only routes: the sample has none.
- Pages without JavaScript, dark mode from the system setting, scrolling (except the end of one post, `post-footer`), hover, focus, animations.
- Code highlighting and responsive iframes (configured, no content uses them); tag and category pages beyond one page.
- Other browsers, performance, the amount of JavaScript shipped, the development server.
