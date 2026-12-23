# Planted defects

The ten web defects of the pre-registration (PREREG.md, "Planted defects", with amendment 1), each planted alone in a copy of the
finished port and judged as the proof judges (structure, pixels with the original's noise floor as budget, console, both
viewports, 17 states).

Hosted run [51341706847](https://github.com/farisbasha/rewrite-anything/actions/runs/51341706847) ("Web seeded defects (hosted)",
branch `astro/api-faithful`, `ffa0023`, the same commit as the web proof run
[51341639844](https://github.com/farisbasha/rewrite-anything/actions/runs/51341639844), 34 of 34), script `examples/lumen/mutants.sh`.

## How a defect is scored

The first row of the run is the unchanged port (`none`): it passes structure, pixels and console on all 34 results, so every failing
(state, viewport, check) result of a defect is its own.

## Result

| Id | Defect | Expected (PREREG) | Failing results | Result |
|---|---|---|---|---|
| w-per-page | 5 posts per page instead of 4 | home, home-page-2 | structure and pixels: home-page-2, home-next, both viewports (8) | caught |
| w-date-format | "Sep 2016" instead of "September 2016" | home and lists | structure and pixels: home, home-page-2, home-next, tag, tag-by-link, category, theme-dark, both viewports (28) | caught |
| w-no-tags | a post's tag list not drawn | post; `post-footer` since amendment 1 | structure and pixels: post-footer, both viewports (4) | caught |
| w-prev-enabled | PREV drawn as enabled on the first page | home (colour) | structure and pixels: category, tag, tag-by-link on the desktop (6) | caught |
| w-avatar-square | the avatar without its round corners | every page with the sidebar | pixels: 23 results, every state with the sidebar on both viewports except theme-dark on the desktop | caught |
| w-theme-not-kept | the switch does not write localStorage | theme-dark-kept only | structure and pixels: theme-dark-kept, both viewports (4) | caught |
| w-default-404 | no own 404 page | not-found | structure and pixels: not-found, both viewports (4) | caught |
| w-tags-by-count | tags sorted by count | tags | structure and pixels: tags and categories, both viewports (8) | caught |
| w-island-static | the theme switch without a `client:` directive | theme-dark, theme-dark-kept | the capture stops: "2 state(s) not captured: theme-dark, theme-dark-kept" (no button to click) | caught (by the capture) |
| w-hydration | island text that differs between server and browser | console | console: all 34 results (34) | caught |

**9 caught by a comparator**, **1 caught by the capture stopping** (w-island-static: the proof stops there too, no comparator
judges it), **none missed**.

## Where the result differs from what was expected

- **w-per-page, w-prev-enabled on `home`.** The fifth post and the pagination are below the first viewport of `home`: w-per-page is
  caught on page 2 and w-prev-enabled on the shorter tag and category pages (desktop) instead.
- **w-avatar-square on `theme-dark` (desktop).** Not caught there: the squared corners are not drawn differently on the dark
  background at that size (not looked into further). Every other state with the sidebar catches it.

Before (run [51279071063](https://github.com/farisbasha/rewrite-anything/actions/runs/51279071063), `302d22e`, the astro:assets
port whose control row already failed 33 results): 9 caught by a comparator, 1 by the capture stopping, none missed.

## Re-run on `main` after the judge changes of 23 December

The judge changed on 23 December 2026 in four ways that touch a planted-defect table: a defect counts as caught only through
failures beyond the control run (#999, which made the rule of "How a defect is scored" a script), link names come from the image's
`alt` (#971), a form field's current value is compared (#972), and heading levels are compared (#991). The ten web defects were run
again with the judge of `main` (`c1abf4e4`), same port, same defects: hosted run
[51330506513](https://github.com/farisbasha/rewrite-anything/actions/runs/51330506513) (23 December 2026, UTC).

**Unchanged: 9 caught by a comparator, 1 caught by the capture stopping, none missed, none already failing in control.** The unchanged
port still fails 33 results (the same count as run 51279071063), and `scripts/web-proof/score-defects.mjs` on the run's files scores
every comparator row as caught with the same numbers of added failures as the table above (4, 14, 4, 3, 20, 2, 2, 4 and, for
w-hydration, 34 console results). `w-island-static` stops the capture, as before, so the script lists it as "error" (nothing to
score); the table keeps it as caught by the capture. The control's 33 are again 24 structure and 9 pixel results.

## API defects (PREREG.md, amendment 2)

Hosted run [51337637328](https://github.com/farisbasha/rewrite-anything/actions/runs/51337637328) of "API seeded defects (hosted)"
on the branch `astro/api-faithful` (`5a943f1`, the commit of the API proof run
[51336009225](https://github.com/farisbasha/rewrite-anything/actions/runs/51336009225), 103 of 103), script
`scripts/api-proof/mutants.mjs`, table `examples/api-gatsby-to-astro/rig/mutants.json` (the feed and social-image patches
re-anchored on the rewritten lines, same defects). The unchanged port's row (`baseline-unmodified`) has no finding, so every
finding of a defect is beyond the control run.

| Id | Defect | Result | Findings (the first) |
|---|---|---|---|
| a-feed-order | feed items oldest first | caught | 1: `/rss.xml` |
| a-feed-link-slash | feed item links end in a slash | caught | 1: `/rss.xml` |
| a-sitemap-no-tags | `/tags/` missing from the sitemap | caught | 1: `/sitemap-0.xml` |
| a-page-path | the second index page at `/page/2` | caught | 4: `GET /page/1` answers 404 |
| a-tag-path | tag pages at the raw tag (served URL-encoded) | caught | 25: `GET /tag/architecture` answers 404 |
| a-no-description | pages without their meta description | caught | 55: the facts of `/` |
| a-no-target | sidebar contact links without `target="_blank"` | caught | 45: the facts of `/` |
| a-image-relative | the social image meta without the site address | caught | 14: the facts of `/pages/about` |
| a-drafts | drafts not filtered out of the feed | missed, as registered | none: the sample has no draft post |

**8 of 8 caught**, a-drafts missed as registered (the sample cannot show it).

Before (runs [51317927440](https://github.com/farisbasha/rewrite-anything/actions/runs/51317927440) and
[51320148286](https://github.com/farisbasha/rewrite-anything/actions/runs/51320148286), branch `astro-2-api`, the port without
Gatsby's image addresses, 146 findings in its control run): 3 caught, 6 already failing in control (the feed and every page
already differed).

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
