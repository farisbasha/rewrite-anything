# Planted defects

Written in the pre-registration before the port (PREREG.md, "Planted defects"): 12 API defects and 10 web defects.

## API (every address)

Hosted run [50213493950](https://github.com/farisbasha/rewrite-anything/actions/runs/50213493950) ("API seeded defects (hosted)", branch
`gatsby/port-main`, `rwa prove api --no-probes --noise-runs 0`), table `examples/api-gatsby-to-nextjs/rig/mutants.json`, result
`examples/api-gatsby-to-nextjs/results/mutants.json`. The unmodified port first: no finding.

| Id | Defect | Where | Expected finding | Result | Why missed |
|---|---|---|---|---|---|
| a-feed-order | feed items oldest first | `scripts/build-content.mjs` | `/rss.xml` | caught | |
| a-feed-link-slash | feed item links with a trailing slash | `scripts/build-content.mjs` | `/rss.xml` | caught | |
| a-sitemap-no-tags | `/tags/` missing from the sitemap | `scripts/build-content.mjs` | `/sitemap-0.xml` | caught | |
| a-sitemap-no-slash | sitemap addresses without the slash | `scripts/build-content.mjs` | `/sitemap-0.xml` | caught | |
| a-page-path | second index page at `/page/2` | `scripts/build-content.mjs` | `/page/1` 404, links, sitemap | caught | |
| a-tag-path | tag pages at the URL-encoded tag | `scripts/build-content.mjs` | 24 tag addresses 404, sitemap | caught | |
| a-no-description | a post without its meta description | `src/templates/templates.tsx` | post facts (10) | caught | |
| a-no-target | contact links without `target="_blank"` | `src/components/sidebar-contacts/` | every page with the sidebar (45) | caught | |
| a-image-relative | social image meta without the site address | `src/templates/templates.tsx` | post facts (10) | caught | |
| a-srcset-width | the 1440 width missing from markdown images | `scripts/images.mjs` | image addresses 404, facts (23) | caught | |
| a-manifest | manifest `short_name` changed | `scripts/build-content.mjs` | `/manifest.webmanifest` | caught | |
| a-drafts | drafts not filtered out | `scripts/build-content.mjs` | none (no draft in the content) | missed | The sample has no draft post (every post has `draft: false`), so nothing changes. Expected miss, written in the pre-registration. |

11 of 12 caught, the one miss expected and explained.

## Web (pages)

`examples/lumen/mutants.sh` holds the ten web defects of the pre-registration (w-per-page, w-date-format, w-no-tags, w-prev-enabled,
w-avatar-square, w-theme-not-kept, w-default-404, w-image-plain, w-tags-by-count, w-hydration). **They had not been run when this was written** (first run: last section): the lane
was wound down (owner, 18 Dec) before a hosted run of "Web seeded defects", and a run is only meaningful once the open finding in
`proof/README.md` (the original's own variation on the index page) is settled, because a home-page state that already fails would
mark every home-page defect caught for the wrong reason. No result was claimed for them then.

How it ran: hosted ubuntu-latest runner, Docker, 18 Dec 2026 (API). Web: first run 23 December 2026, below.

## Web defects, first run (23 December 2026)

The ten web defects above had not been run. They ran on `main` (`ab4af7be`), under the judge of that day (#999, #971, #972, #991):
hosted run [51390302323](https://github.com/farisbasha/rewrite-anything/actions/runs/51390302323) (`web-mutants.yml`, 23 December 2026,
UTC), `examples/lumen/mutants.sh`, both viewports, structure, pixels and console; the original is built and captured once in the run.

| Id | Structure | Pixel | Console | Result | Failing states |
|---|---|---|---|---|---|
| w-per-page | fail | fail | pass | caught | `home-next`, `home-page-2` |
| w-date-format | fail | fail | pass | caught | 7 states (`home`, `category`, `tag`, ...) |
| w-no-tags | pass | pass | pass | missed | none |
| w-prev-enabled | fail | fail | pass | caught | `category`, `tag`, `tag-by-link` |
| w-avatar-square | pass | fail | pass | caught (pixels only) | 11 states with the author sidebar |
| w-theme-not-kept | fail | fail | pass | caught | `theme-dark-kept` |
| w-default-404 | fail | fail | pass | caught | `not-found` |
| w-image-plain | fail | fail | pass | caught | `page-about`, `page-contacts`, `post`, 3 more |
| w-tags-by-count | fail | fail | pass | caught | `categories`, `tags` |
| w-hydration | pass | pass | fail | caught (console only) | all 16 states |

**9 of 10 caught, 1 missed (`w-no-tags`), 0 errors.** Two limits of this result, stated plainly:

- `mutants.sh` of this example has no control row (the port unchanged, judged the same way), so the control-relative rule of #999 cannot be
  applied: a "caught" here means a check failed, and whether a failure is also one of the unchanged port's is not shown by this run. The
  unchanged port passed 32 of 32 in web run 50221892759 (amendment 1, above), which is the only evidence for a clean control. A control row
  is a change to the runner, left for a follow-up.
- `w-no-tags` is a miss and its cause was not looked into: no check differs in any of the 16 states. It is reported as a miss, not as expected.
