# Planted defects

The ten web defects of the pre-registration (PREREG.md, "Planted defects", with amendment 1), each planted alone in a copy of the
finished port and judged as the proof judges (structure, pixels with the original's noise floor as budget, console, both
viewports, 17 states).

Hosted run [51279071063](https://github.com/farisbasha/rewrite-anything/actions/runs/51279071063) ("Web seeded defects (hosted)",
branch `astro-2-constrained`, `302d22e`, the same commit as the web proof run
[51279064711](https://github.com/farisbasha/rewrite-anything/actions/runs/51279064711)), script `examples/lumen/mutants.sh`.

## How a defect is scored

The unchanged port already fails (README.md, Result), so "the proof fails" says nothing. The first row of the run is the unchanged
port (`none`): 33 failing results by check, 24 structure (the avatar markup, images.07) and 9 pixels (inside the re-encoded
photographs, images.09). A defect is **caught** only by the (state, viewport, check) results it adds to that row; the failures it
shares with the unchanged port do not count.

## Result

| Id | Defect | Expected (PREREG) | Added failures | Result | Why missed |
|---|---|---|---|---|---|
| w-per-page | 5 posts per page instead of 4 | home, home-page-2 | pixels: home-page-2 and home-next, both viewports (4) | caught | |
| w-date-format | "Sep 2016" instead of "September 2016" | home and lists | pixels: home, home-page-2, home-next, tag, tag-by-link, category, theme-dark, both viewports (14) | caught | |
| w-no-tags | a post's tag list not drawn | post; `post-footer` since amendment 1 | structure and pixels: post-footer, both viewports (4) | caught | |
| w-prev-enabled | PREV drawn as enabled on the first page | home (colour) | pixels: category, tag, tag-by-link on the desktop (3) | caught | |
| w-avatar-square | the avatar without its round corners (both `border-radius` lines since amendment 1) | every page with the sidebar | pixels: the 12 states with the sidebar on both viewports except theme-dark, and except page-about and page-contacts on the desktop, which already fail pixels (20) | caught | |
| w-theme-not-kept | the switch does not write localStorage | theme-dark-kept only | structure: theme-dark-kept, both viewports (2) | caught | |
| w-default-404 | no own 404 page | not-found | pixels: not-found, both viewports (2) | caught | |
| w-tags-by-count | tags sorted by count | tags | pixels: tags and categories, both viewports (4) | caught | |
| w-island-static | the theme switch without a `client:` directive | theme-dark, theme-dark-kept | the capture stops: "2 state(s) not captured: theme-dark, theme-dark-kept" (no button to click) | caught (by the capture) | |
| w-hydration | island text that differs between server and browser | console | console: all 34 results (34) | caught | |

**9 caught by a comparator**, **1 caught by the capture stopping** (w-island-static: the proof stops there too, no comparator
judges it), **none missed**.

## Where the result differs from what was expected

- **w-per-page, w-prev-enabled on `home`.** The `home` state fails structure on the unchanged port (avatar markup), so only a pixel
  change on it can count, and the fifth post and the pagination are below its first viewport: w-per-page is caught on page 2 and
  w-prev-enabled on the shorter tag and category pages (desktop) instead. w-date-format changes the dates in the first viewport, so
  `home` catches it by pixels.
- **w-avatar-square on `theme-dark`.** Not caught there on either viewport: the squared corners are not drawn differently on the
  dark background (not looked into further). Every other state with the sidebar catches it.

## API defects (PREREG.md, amendment 2)

Hosted runs of "API seeded defects (hosted)" on the branch `astro-2-api`, script `scripts/api-proof/mutants.mjs`, table
`examples/api-gatsby-to-astro/rig/mutants.json`: [51317927440](https://github.com/farisbasha/rewrite-anything/actions/runs/51317927440)
(all nine) and [51320148286](https://github.com/farisbasha/rewrite-anything/actions/runs/51320148286) (a-sitemap-no-tags alone, after its patch text was re-anchored). The unchanged port's run has 146
findings (the API proof fails, README.md), and a defect counts only by findings beyond those. The API proof reports one body finding
per request, so a defect that changes only requests the unchanged port already fails is "already failing in control": no evidence
either way.

| Id | Defect | Result | Findings beyond the unchanged port |
|---|---|---|---|
| a-feed-order | feed items oldest first | already failing in control | none: `/rss.xml` already differs (another feed writer) |
| a-feed-link-slash | feed item links end in a slash | already failing in control | none: `/rss.xml` already differs |
| a-sitemap-no-tags | `/tags/` missing from the sitemap | caught | 1: `/sitemap-0.xml` (which the unchanged port now passes) |
| a-page-path | the second index page at `/page/2` | caught | 3 (the first: `GET /page/1` answers 404) |
| a-tag-path | tag pages at the raw tag (served URL-encoded) | caught | 25 (the first: `GET /tag/architecture` answers 404) |
| a-no-description | pages without their meta description | already failing in control | none: every page's facts already differ (the avatar's image addresses) |
| a-no-target | sidebar contact links without `target="_blank"` | already failing in control | none: same pages |
| a-image-relative | the social image meta without the site address | already failing in control | none: same pages |
| a-drafts | drafts not filtered out of the feed | expected miss (already failing in control) | none: the sample has no draft, and the feed already differs |

**3 caught** (a-sitemap-no-tags, a-page-path, a-tag-path: each changes an address or a file the unchanged port gets right),
**6 already failing in control** (no evidence either way: the feed and every page already differ), of which a-drafts was the
registered miss. None missed. The page-level defects can only count once the pages' facts match, which needs the image addresses
(images.03).

## History

Run [51205088344](https://github.com/farisbasha/rewrite-anything/actions/runs/51205088344) (`59a3df3`, 16 states, before
amendment 1): 8 caught by a comparator, 1 by the capture stopping, 1 missed. w-no-tags was missed: the tag list is below the first
viewport of `post` on both devices, so amendment 1 added `post-footer`. w-avatar-square was caught on the phone only (11 results):
removing the wrapper's rounding left the image inside it round, so amendment 1 plants both lines.

Run [51167417588](https://github.com/farisbasha/rewrite-anything/actions/runs/51167417588) (`1c51131`, before the image links, the
announcer and the avatar wrapper) ran 8 of the 10 and stopped at `w-island-static`: a capture that stops ended the script. Its rows,
scored against the web run of the same commit
([51167249325](https://github.com/farisbasha/rewrite-anything/actions/runs/51167249325)), gave the same caught and missed defects
for those eight. The script now records `capture-error` and `build-error` rows and goes on, and writes the unchanged port first
(PORT-LOG.md, entry 16). The text of every defect is unchanged; the effect of w-avatar-square is smaller since the avatar change of
entry 15 (above).

How it ran: hosted ubuntu-26.04 runner, Chrome, Node 22 (newest), 23 Dec 2026.
