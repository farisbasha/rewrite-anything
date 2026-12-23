# Planted defects

The ten web defects of the pre-registration (PREREG.md, "Planted defects"), each planted alone in a copy of the finished port
and judged as the proof judges (structure, pixels with the original's noise floor as budget, console, both viewports).

Hosted run [51205088344](https://github.com/farisbasha/rewrite-anything/actions/runs/51205088344) ("Web seeded defects (hosted)",
branch `astro/gatsby-port`, `59a3df3`, the same commit as the web proof run
[51205082803](https://github.com/farisbasha/rewrite-anything/actions/runs/51205082803)), script `examples/lumen/mutants.sh`.

## How a defect is scored

The unchanged port already fails (README.md, Result), so every state fails before any defect is planted and "the proof fails"
says nothing. The first row of the run is the unchanged port (`none`): 35 failing results by check, 24 structure (the avatar
markup, images.07) and 11 pixels (the re-encoded photographs, images.09, and the desktop tag list). A defect is **caught** only by
the (state, viewport, check) results it adds to that row; the failures it shares with the unchanged port do not count.

## Result

| Id | Defect | Expected (PREREG) | Added failures | Result | Why missed |
|---|---|---|---|---|---|
| w-per-page | 5 posts per page instead of 4 | home, home-page-2 | pixels: home-page-2 and home-next, both viewports (4) | caught | |
| w-date-format | "Sep 2016" instead of "September 2016" | home and lists | pixels: home, home-page-2, home-next, tag, tag-by-link, category, theme-dark, both viewports (14) | caught | |
| w-no-tags | a post's tag list not drawn | post | none | **missed** | The tag list is in the post's footer, below the first viewport on both devices; the judge reads the first viewport only. |
| w-prev-enabled | PREV drawn as enabled on the first page | home (colour) | pixels: category, tag, tag-by-link on the desktop (3) | caught | |
| w-avatar-square | the avatar without its round corners | every page with the sidebar | pixels: the 11 phone states with the sidebar except theme-dark (11); weaker than registered, see below | caught | |
| w-theme-not-kept | the switch does not write localStorage | theme-dark-kept only | structure: theme-dark-kept, both viewports (2) | caught | |
| w-default-404 | no own 404 page | not-found | pixels: not-found, both viewports (2) | caught | |
| w-tags-by-count | tags sorted by count | tags | pixels: categories both viewports, tags on the phone (3) | caught | |
| w-island-static | the theme switch without a `client:` directive | theme-dark, theme-dark-kept | the capture stops: "2 state(s) not captured: theme-dark, theme-dark-kept" (no button to click) | caught (by the capture) | |
| w-hydration | island text that differs between server and browser | console | console: all 32 results (32) | caught | |

**8 caught by a comparator** (w-avatar-square weaker than registered: phone only, see below), **1 caught by the capture
stopping** (w-island-static: the proof stops there too, no comparator judges it) and **1 missed** (w-no-tags, not expected in the
pre-registration).

## Where the result differs from what was expected

- **w-no-tags (missed).** The judge reads the first viewport of each state. On the post the tag list is in the footer, after the
  whole markdown body (a photograph, a list, a quotation), below the first viewport on both devices, so nothing on screen changes.
  The pre-registration expected `post` to catch it; it does not. A state scrolled to the footer would.
- **w-per-page, w-prev-enabled, w-date-format on `home`.** The `home` state fails structure on the unchanged port (avatar markup), so
  only a pixel change on it can count. The fifth post and the pagination are below the first viewport of `home`: w-per-page is caught
  on page 2 and w-prev-enabled on the shorter tag and category pages (desktop) instead of on `home`. w-date-format changes the dates
  in the first viewport, so `home` catches it by pixels.
- **w-avatar-square (phone only).** The port now puts the avatar's class on the `<picture>` (images.07), and the original's style
  rounds the image inside it separately (`.photo img { border-radius: 50% }`). Removing the wrapper's rounding leaves the image round
  and squares only its 1 px near-white border: the phone (2.8x) catches it, the desktop does not count a difference (not looked into further).
- **w-tags-by-count.** The desktop `tags` state already fails pixels on the unchanged port (9 px), so only the phone counts there; the
  same sort also orders the categories, which both viewports catch.

## History

Run [51167417588](https://github.com/farisbasha/rewrite-anything/actions/runs/51167417588) (`1c51131`, before the image links, the
announcer and the avatar wrapper) ran 8 of the 10 and stopped at `w-island-static`: a capture that stops ended the script. Its rows,
scored against the web run of the same commit
([51167249325](https://github.com/farisbasha/rewrite-anything/actions/runs/51167249325)), gave the same caught and missed defects
for those eight. The script now records `capture-error` and `build-error` rows and goes on, and writes the unchanged port first
(PORT-LOG.md, entry 16). The text of every defect is unchanged; the effect of w-avatar-square is smaller since the avatar change of
entry 15 (above).

How it ran: hosted ubuntu-26.04 runner, Chrome, Node 22 (newest), 23 Dec 2026.
