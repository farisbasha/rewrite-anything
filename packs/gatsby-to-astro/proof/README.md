# Proof

One application, the lumen blog starter (Gatsby 5.14.6) at `e112818`, moved to Astro as a static site. Pre-registered in
[PREREG.md](PREREG.md): the pages by the web proof ([examples/lumen](../examples/lumen)).

Status: experimental until the ledger runs on `main` (`rwa ledger show gatsby-to-astro`).

## Result (hosted run [51205082803](https://github.com/farisbasha/rewrite-anything/actions/runs/51205082803), 23 Dec 2026: 0 of 32, fail)

Web proof on hosted runners from the branch `astro/gatsby-port` (`59a3df3`, before the branch was rebased on main; the example folder is unchanged since), Astro 7.5.3, Chrome 159, `failOn: none` for the
report; the criteria of PREREG.md are unchanged (no waiver, no ignore rule, pixel budget = the original's noise floor, 0 px).
Report: [results/proof-report.v0.json](results/proof-report.v0.json), how it got there: [PORT-LOG.md](PORT-LOG.md).

| Check | Phone | Desktop | All |
|---|---|---|---|
| Structure | 4 of 16 | 4 of 16 | 8 of 32 |
| Pixels (budget 0 px) | 12 of 16 | 9 of 16 | 21 of 32 |
| Console | 16 of 16 | 16 of 16 | 32 of 32 |
| **All three** | 0 of 16 | 0 of 16 | **0 of 32** |

Every failure has a named cause: the avatar markup (structure, 24 results) and the re-encoded markdown photograph (pixels,
10 results) are the two known differences below; the desktop tag list differs by 9 px of text anti-aliasing in its counts
(cause not confirmed, one result). The states that pass structure are the four post states, which have no sidebar and show the
photograph, so none passes all three. Planted defects: [DEFECTS.md](DEFECTS.md). The pack stays experimental.

## Known difference: GatsbyImage's markup (rule images.07)

`<GatsbyImage>` writes a sizer image, a placeholder box, the image and a `<noscript>` copy of the `<picture>` with Gatsby's
image addresses. The structure check reads that copy as the text of the avatar's link and counts the sizer as a second image, so
every page with the sidebar fails (24 of 32 results). astro:assets writes one `<picture>`. Matching the original means writing
gatsby-plugin-image's markup and addresses by hand, which is not a port to astro:assets; the port keeps the component's class on
the wrapper, so the avatar draws the same: the pixel check passes 21 of those 24 results, and the other three differ elsewhere
(the photograph of the two pages, the tag list's counts).

## Known difference: re-encoded photographs (rule images.09)

gatsby-plugin-sharp resizes the markdown images into a `srcset` with its own encoder settings; Astro writes one full-size WebP
with its own sharp. The image's place, size and the text around it match; the pixels inside the photograph differ by 274 to
10,623 px on the 10 results that show it (the four post states on both viewports, the two pages on the desktop).

## Not covered

- Every address that is not a page (feed, sitemaps, manifest, icons, image files): no API proof in this first application.
- MDX, `GATSBY_` environment variables and client-only routes: the sample has none.
- Pages without JavaScript, dark mode from the system setting, scrolling, hover, focus, animations.
- Code highlighting and responsive iframes (configured, no content uses them); tag and category pages beyond one page.
- Other browsers, performance, the amount of JavaScript shipped, the development server.
