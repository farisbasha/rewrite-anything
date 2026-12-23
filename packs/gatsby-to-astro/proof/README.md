# Proof

One application, the lumen blog starter (Gatsby 5.14.6) at `e112818`, moved to Astro as a static site. Pre-registered in
[PREREG.md](PREREG.md): the pages by the web proof ([examples/lumen](../examples/lumen)) and, since amendment 2, every address by
the API proof ([examples/api-gatsby-to-astro](../../../examples/api-gatsby-to-astro)).

Status: from the ledger (`rwa ledger show gatsby-to-astro`); both proofs pass from `main` (web run
[51370405710](https://github.com/farisbasha/rewrite-anything/actions/runs/51370405710) 34 of 34, API run
[51370397901](https://github.com/farisbasha/rewrite-anything/actions/runs/51370397901) 103 of 103, `35167f4`).

## Result (hosted run [51341639844](https://github.com/farisbasha/rewrite-anything/actions/runs/51341639844), 23 Dec 2026: 34 of 34, pass)

Web proof on hosted runners from the branch `astro/api-faithful` (`ffa0023`, the same commit as the API proof below), Astro 7.5.3,
Chrome 159, Node 22.24.0; the criteria of PREREG.md with its amendment 1 (17 states, both viewports), no waiver, no ignore rule,
pixel budget = the original's noise floor, 0 px. The report in [results/](results) is the ledger run from `main`
[51370405710](https://github.com/farisbasha/rewrite-anything/actions/runs/51370405710) (34 of 34, the same port tree); how it got there: [PORT-LOG.md](PORT-LOG.md).

| Check | Phone | Desktop | All |
|---|---|---|---|
| Structure | 17 of 17 | 17 of 17 | 34 of 34 |
| Pixels (budget 0 px) | 17 of 17 | 17 of 17 | 34 of 34 (0 px differ on every result) |
| Console | 17 of 17 | 17 of 17 | 34 of 34 |
| **All three** | 17 of 17 | 17 of 17 | **34 of 34** |

The two known differences of the earlier runs are gone with the port that keeps Gatsby's addresses (PORT-LOG.md, entries 21 to
24): the avatar is GatsbyImage's own markup (images.11, was images.07) and the photographs are gatsby-plugin-sharp's own files
(images.10, was images.09). Planted web defects ([DEFECTS.md](DEFECTS.md), run
[51341706847](https://github.com/farisbasha/rewrite-anything/actions/runs/51341706847), against a control row that passes all 34): 9 of 10
caught by a comparator, 1 by the capture stopping, none missed. The ledger decides the status (both proofs from `main`).

Earlier: run [51334400418](https://github.com/farisbasha/rewrite-anything/actions/runs/51334400418) (`8bc9b25`, before
gatsby-remark-images' browser script), 30 of 34: pixels and console 34 of 34, structure failed on `page-about`, `page-contacts`
(desktop) and `post-by-link` (both) with one extra box, the blurred placeholder that the original hides once the image has loaded;
run [51279064711](https://github.com/farisbasha/rewrite-anything/actions/runs/51279064711) (astro:assets), 3 of 34: structure 10,
pixels 25, console 34; run [51205082803](https://github.com/farisbasha/rewrite-anything/actions/runs/51205082803) (16 states), 0 of 32.

## API proof (hosted run [51341646965](https://github.com/farisbasha/rewrite-anything/actions/runs/51341646965), 23 Dec 2026: 103 of 103, pass)

Branch `astro/api-faithful` (`ffa0023`), the 103 addresses of PREREG.md amendment 2, `failOn: any`; noise floor 0 of 103 (the
original against itself), no waiver, no ignore rule. The report in [examples/api-gatsby-to-astro/results](../../../examples/api-gatsby-to-astro/results) is the
ledger run from `main` [51370397901](https://github.com/farisbasha/rewrite-anything/actions/runs/51370397901) (103 of 103, same port tree).
Every page, the feed, both sitemaps, the manifest, the favicon, the 8 icons and the 35 resized images answer as the original's.

What it took (PORT-LOG.md, entries 21 to 23): Gatsby's image files made at Gatsby's addresses by Gatsby's own pipeline on the
original's sharp 0.32.6 (images.10 to images.12), gatsby-remark-images' HTML and GatsbyImage's server markup written as the plugins
wrote them, gatsby-plugin-manifest's icons and manifest (images.13), and the feed built with gatsby-plugin-feed's library `rss` 1.2.2
(plugins.02). The image bytes match when the port is built on Linux, as the proof builds it; built on macOS the same sharp writes
other bytes (gatsby-to-nextjs PORT-LOG.md, entry 8; not measured for this port).

Earlier: ledger run from `main` [51323877167](https://github.com/farisbasha/rewrite-anything/actions/runs/51323877167) and branch run
[51317863087](https://github.com/farisbasha/rewrite-anything/actions/runs/51317863087), 2 of 103 (astro:assets: 45 addresses
answered 404, the 53 pages and the feed differed); branch runs on the way: 88 of 103
([51331640414](https://github.com/farisbasha/rewrite-anything/actions/runs/51331640414)), 102 of 103
([51334377539](https://github.com/farisbasha/rewrite-anything/actions/runs/51334377539)), 103 of 103
([51336009225](https://github.com/farisbasha/rewrite-anything/actions/runs/51336009225)).

## Former known differences (astro:assets route)

Until PORT-LOG.md entry 21 the port used astro:assets, with two known differences: GatsbyImage's markup (images.07: the structure
check read the `<noscript>` copy and the sizer image, 24 results) and the re-encoded photographs (images.09: another sharp and
libvips, 1 to 6,796 px inside the photograph). Both are gone since the port writes the plugins' markup and Gatsby's own files; the
rules stay for a port that takes the astro:assets route.

## Not covered

- MDX, `GATSBY_` environment variables and client-only routes: the sample has none.
- Pages without JavaScript, dark mode from the system setting, scrolling (except the end of one post, `post-footer`), hover, focus, animations.
- Code highlighting and responsive iframes (configured, no content uses them); tag and category pages beyond one page.
- Other browsers, performance, the amount of JavaScript shipped, the development server (the integration copies Gatsby's files into
  the build output only; `astro dev` does not serve them). Image bytes were matched on Linux only (gatsby-to-nextjs saw other bytes on macOS).
