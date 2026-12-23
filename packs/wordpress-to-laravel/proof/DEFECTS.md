# Planted defects

The 18 defects pre-registered in [PREREG.md](PREREG.md) (Planted defects), each put alone into a copy of the finished port and
judged on GitHub-hosted runners, 20 December 2026. A defect named for both proofs has two rows. "Caught" = the proof fails at
least one address or state.

- API: [scripts/api-proof/mutants.mjs](../../../scripts/api-proof/mutants.mjs) with the patch table
  [rig/mutants.json](../../../examples/api-wordpress-to-laravel/rig/mutants.json), workflow "API seeded defects", run
  [50657773810](https://github.com/farisbasha/rewrite-anything/actions/runs/50657773810) (`--no-probes --noise-runs 0`, the
  workflow's default). The control row (the port unchanged, rebuilt and judged the same way) gave 0 findings. Result file:
  [results/api-mutants.json](results/api-mutants.json).
- Web: [mutants.sh](../examples/theme-unit-test/mutants.sh) with
  [defects/web-defects.json](../examples/theme-unit-test/defects/web-defects.json), workflow "Web seeded defects", run
  [50661654693](https://github.com/farisbasha/rewrite-anything/actions/runs/50661654693): all 27 states at both viewports, structure,
  pixels and console. The unchanged port (baseline row) passed all three. Result file: [results/web-mutants.tsv](results/web-mutants.tsv).

| Id | Defect | Where | Expected finding | Result | Why missed |
|---|---|---|---|---|---|
| broken-permalink | posts linked as `/<slug>/` | API | facts: link targets | caught | |
| missing-redirect | `/?p=<id>` answers 404, not 301 | API | status | caught | |
| wrong-pagination | 9 posts per page instead of 10 | API | facts, `/page/7/` | caught | |
| wrong-pagination | the same | web | home-page-2, home-last-page | caught | |
| missing-category | Template: Comments loses its second category | API | facts of the post, archive, feed | caught | |
| missing-category | the same | web | the post's state (post-comments) | caught | |
| changed-menu | two primary menu items swapped | API | facts: link order | caught | |
| changed-menu | the same | web | menu-open, phone | caught | |
| missing-feed-item | the oldest item of each posts feed dropped | API | feed body | caught | |
| wrong-date-format | `Y-m-d` instead of `F j, Y` | API | facts: text | caught | |
| wrong-date-format | the same | web | pixels, structure | caught | |
| lost-alt-text | `alt` emptied in a single view's content | API | facts: image alt | caught | |
| lost-alt-text | the same | web | structure (image names) | caught | |
| canonical-without-slash | canonical link without the slash | API | facts: head link | caught | |
| feed-content-type | RSS 2 feeds served as `text/xml` | API | content type | caught | |
| framework-cache-control | Symfony's default `Cache-Control: no-cache, private` left in | API | header `cache-control` | caught | |
| session-cookies | the `web` middleware group (session, `XSRF-TOKEN`) | API | cookies | caught | |
| cacheable-404 | the 404 without `nocache_headers()` | API | headers `cache-control`, `expires` | caught | |
| redirect-302 | redirects with `redirect()` (302) | API | status | caught | |
| trailing-slash-rule | Laravel's stock trailing-slash rule in `.htaccess` | API | status, `Location` | caught | |
| no-compression | mod_deflate off for the site | API | header `vary` | caught | |
| escaped-title | the single view's title escaped | API | facts: title | caught | |
| feed-whitespace | one tab lost in each RSS 2 item | API | feed body | caught | |

23 of 23 rows caught: every one of the 18 defects by every check named for it.

What each was seen as (API: number of findings and the first one; web: the failing states):

- broken-permalink 213 (`/` facts); missing-redirect 222 (`/?p=` 404 instead of 301); wrong-pagination 46 (`/page/7/` 200 instead
  of 404), web: home-page-2 and home-last-page at both viewports (pixels and structure), and others; missing-category 11 (`/2012/`
  facts), web: post-comments desktop (pixels; the structure check passed there, as it did for wordpress-to-nextjs);
  changed-menu 420, web: menu-open at both viewports and every desktop state; missing-feed-item 21; wrong-date-format 275, web: 23
  results; lost-alt-text 15, web: post-gallery at both viewports (structure: images without a name); canonical-without-slash 84;
  feed-content-type 202; framework-cache-control 980 (`cache-control` "no-cache, private" where WordPress sends none);
  session-cookies 2,222 (`laravel_session` and `XSRF-TOKEN` set); cacheable-404 140 (70 404s × 2 headers); redirect-302 464;
  trailing-slash-rule 2,867 (308 where WordPress answers 404, 301 or 200); no-compression 569 (`vary` absent); escaped-title 3
  (the three titles with markup or entities); feed-whitespace 149.

## Re-run on `main` after the judge changes of 23 December

The judge changed on 23 December 2026 in four ways that touch a planted-defect table: a defect counts as caught only through
failures beyond the control run (#999, new label "already failing in control"), link names come from the image's `alt` (#971), a
form field's current value is compared when one side is empty (#972), and heading levels are compared (#991). All 5 defects were
run again with the judge of `main` (`ab4af7be`), the same port and the same defects: hosted run
[feed-whitespace](https://github.com/farisbasha/rewrite-anything/actions/runs/feed-whitespace) (23 December 2026, UTC).

**Unchanged: 5 of 5 caught, 0 missed, 0 already failing in control, 0 errors.** The control (the unchanged port) passes all three checks, so the control-relative rule of #999 changes nothing here, and no verdict of any row differs from the table above.

Only the five web rows are run here; the API rows of this table are judged by the API proof, whose control gave 0 findings, so #999 changes nothing for them.
