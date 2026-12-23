# Pre-registration: gatsby-to-astro

Written 23 December 2026, **before any line of the port exists**. The original is the one `gatsby-to-nextjs` pre-registered and
proved (lumen at `e112818`), built by the same script, captured with the same flow on the same devices. No Astro code was written
or run against it. This file is the contract: the port is written after it is merged.

## Application

- Repository: https://github.com/alxshelepenok/lumen
- Commit: `e112818e95f28d74846565df380381b8ea534baf` (release 2.0.62, committed 15 February 2026: the last commit on Gatsby; the next
  one, `0a33000` "replace gatsby with astro", is the author's own move of the project to Astro. The port of this pack is written from
  the Gatsby sources at the pin; the author's Astro commits are not read or copied, so the proof judges this pack's rules and not
  upstream's port.)
- Licence: MIT, `LICENSE` at that commit ("Copyright (c) 2016-2026 Alex Shelepenok")
- What it is and who uses it: a blog starter, about 2,000 stars, maintained since 2016, used as the base of many personal blogs. At
  the pin: Gatsby 5.14.6, React 18.3, markdown through `gatsby-transformer-remark` 6.14 (remark-images, prism, autolink headers,
  smartypants, external links, responsive iframes), `gatsby-plugin-image` 3.14 with `gatsby-plugin-sharp` 5.14 (sharp 0.32.6),
  `gatsby-plugin-feed`, `gatsby-plugin-sitemap`, `gatsby-plugin-manifest`, Google gtag, Sentry (no DSN at build), SCSS modules, a
  light/dark switch kept in localStorage. Pages come from GraphQL page queries and static queries (`useStaticQuery`, `StaticQuery`),
  `gatsby-node` (`createPages`, `onCreateNode`), `gatsby-ssr` (`onRenderBody`: the inline theme script, `lang`) and
  `wrapRootElement` (the state provider). Every one of these has an Astro counterpart the pack must map.
- Size: 5 posts, 2 pages, 12 tags, 4 categories; 26 pages built (index in two pages of 4, a page per post, page, tag and category,
  the tag and category lists) and the 404 page.
- Candidates looked at and why not used: the five candidates of `packs/gatsby-to-nextjs/proof/PREREG.md` (gatsby-starter-blog: no
  tags, no pagination; gatsby-starter-minimal-blog: its pages live in an npm theme; gatsby-advanced-starter: no push since 2023;
  taniarascia.com: content not under the code's licence; gatsby-starter-hero-blog: archived). Reusing lumen also means its original
  side is already measured on hosted runners (below), so a difference this proof finds is the port's.

## Proof kind and setup

- Kind: **web** (`surfaces: [web]`, the mode `packs/wanted.yaml` names for the pair). The API proof of every address (feed, sitemap,
  manifest, icons, image files) that `gatsby-to-nextjs` also runs is not part of this first application (see "Not compared").
- The original: `examples/lumen/build-original.sh` is the script of `gatsby-to-nextjs` unchanged: it clones the pin, installs with bun
  1.3.9 from the committed `bun.lockb` (`--frozen-lockfile`) and runs `gatsby build` on Node 22 with `UV_THREADPOOL_SIZE=1` (that
  pack's amendment 1: with the default thread pool two posts with the same date change order from build to build on hosted
  runners). **Nothing in the original is changed.**
- The port gets the original's `content/` folder (markdown, images, `config.json`) from the same pin at build time, as a real move
  keeps the content files; no built output of the original is read by the port or its build.
- Web: phone 384 x 762 (Galaxy A22 5G profile, 2.8125x, touch) and desktop 1280 x 900, light mode, the Chrome of the hosted runner,
  the page clock frozen at the default date. Both sides are static folders served by the capture's own static host (file,
  `<path>.html`, `<path>/index.html`, then the build's `404.html` with status 404). Every state starts from a fresh browser.

## What will be compared

### Web proof (pages): 16 states, 2 viewports, 32 results (17 states, 34 results since amendment 1)

[flow.json](../examples/lumen/flow.json), the same file as `packs/gatsby-to-nextjs/examples/lumen/flow.json` until amendment 1 added one state.

| Id | Request or state | How it is reached | Why it matters |
|---|---|---|---|
| home | index page 1: four posts, sidebar, PREV disabled | `/` | page query with limit/skip, `gatsby-plugin-image` avatar, sidebar static query |
| home-page-2 | index page 2: one post, NEXT disabled | `/page/1` | the pagination paths `createPages` writes, reached without the trailing slash |
| home-next | index page 2 | `/`, tap "→ NEXT" | a navigation by a Gatsby `Link` |
| post | a post: body, processed image, figure, date, three tags, author line | `/posts/a-brief-history-of-typography` | markdown pipeline, remark images, tags |
| post-footer | the post scrolled to its end: date, tags, author line (amendment 1) | `/posts/a-brief-history-of-typography`, four page-down key presses | the tag list and the footer, below the first viewport of `post` |
| post-no-tags | a post without tags | `/posts/the-origins-of-social-stationery-lettering` | the optional tag list |
| post-by-link | a post | `/`, tap a post title | navigation from the index to a post |
| page-about | a page with a relative image | `/pages/about` | page template, remark image of a page |
| page-contacts | a page whose image is written `/image.jpg` | `/pages/contacts` | how an absolute image path in markdown resolves |
| tags | tag list with counts | `/tags` | `group` static query, kebab-case paths |
| tag | one tag's posts | `/tag/innovation` | per-tag pages of `createPages` |
| tag-by-link | a tag page | `/tags`, tap "Linotype (1)" | navigation from the tag list |
| categories | category list with counts | `/categories` | |
| category | two posts of a category | `/category/design-inspiration` | |
| not-found | the 404 page, status 404 | `/no-such-page` | the build's own 404 page |
| theme-dark | the dark theme | `/`, click the theme switch | the switch drawn only after hydration (an island in Astro), the class on `<html>` |
| theme-dark-kept | a post in the dark theme | `/`, click the switch, then load a post | localStorage read by the inline script of `onRenderBody` |

### A/A run (the original against itself)

This pack adds no new A/A run: the original side (script, pin, flow, devices) is the one of `gatsby-to-nextjs`, whose hosted A/A run
[50186324250](https://github.com/farisbasha/rewrite-anything/actions/runs/50186324250) passed 32 of 32 with a noise floor of 0 px, and
whose hosted run [50221892759](https://github.com/farisbasha/rewrite-anything/actions/runs/50221892759) measured the floor again with
`UV_THREADPOOL_SIZE=1` (0 px). Every run of this proof measures the floor again from its own two captures of the original.

## Pass criteria

- The pack is `verified` only when the web proof passes on hosted runners, dispatched from `main`, with **no waiver, no ignore rule,
  no hand-typed tolerance and no change to a comparator or threshold**: every one of the 32 results passes the structure check
  (default same-browser tolerances), the replica check with the pixel budget equal to the original's noise floor, and the console
  check (`pageChecks.console`: no error or exception the original does not have). `failOn: any`.
- What this asks of the port, said now: the same page addresses (`/page/1`, `/tag/<kebab-case>`, `/posts/<slug>`) built as
  `<path>/index.html`, links that end in `/`, the original's own 404 page, the same text, order and dates, the theme switch drawn only
  after hydration and kept across a full load, and remark images that look the same once loaded.
- A navigation state (home-next, post-by-link, tag-by-link) passes only if the page it lands on matches the original's page after its
  client-side navigation. Plain `<a>` links (a full page load in Astro) are allowed; whether they match is what the proof finds.

### Planted defects (written now; each run one at a time on the finished port)

Web (`examples/lumen/mutants.sh`, judged by structure, pixels and console on both viewports, with the "Web seeded defects" workflow):

| Id | Defect | Expected |
|---|---|---|
| w-per-page | the index shows 5 posts per page instead of `feedLimit` (4) | caught: home, home-page-2 |
| w-date-format | the feed's date as "Sep 2016" instead of "September 2016" | caught: home and lists |
| w-no-tags | a post's tag list not drawn | caught: post |
| w-prev-enabled | PREV drawn as enabled on the first page | caught: home (colour) |
| w-avatar-square | the avatar without its round corners | caught: every page with the sidebar |
| w-theme-not-kept | the switch changes the class but does not write localStorage | caught: theme-dark-kept only |
| w-default-404 | no own 404 page (the static host's default) | caught: not-found |
| w-tags-by-count | the tag list sorted by count instead of by name | caught: tags |
| w-island-static | the theme switch rendered without a `client:` directive (static, never hydrated) | caught: theme-dark, theme-dark-kept |
| w-hydration | island text that differs between the server and the browser, hidden | caught: console |

## Not compared

- Every address that is not a page: the RSS feed, the sitemaps, the web manifest and its icons, the resized image files and their
  bytes, and the pages without their trailing slash as separate requests. `gatsby-to-nextjs` checks these with an API proof; for
  this pair it is the next proof to add (a rig under `examples/api-gatsby-to-astro/`), and until then the pack's rules on them carry
  upstream-documentation evidence only.
- MDX, environment variables (`GATSBY_` prefix) and client-only routes: the sample has none; their rules carry upstream-documentation
  evidence only.
- `pageChecks.withoutJavaScript`: the theme switch of every page is drawn only after hydration on the original (`useEffect`), so a
  page without JavaScript never matches the original's loaded page.
- Dark mode from the system setting (`prefers-color-scheme`): the browser is light; dark is covered through the switch only.
- Scrolling, hover and focus, animations (the switch's transition, the image fade-in), lazy images below the fold after scrolling.
- Code highlighting (prism) and responsive iframes: configured, but no post has a code block or an iframe.
- Tag and category pages beyond one page: every tag has one post and the largest category two.
- Gatsby's own files (`page-data/`, JavaScript chunks, `_gatsby/`, `~partytown/`) and Astro's (`_astro/`): how each framework works,
  not pages of the site.
- The gtag script's requests to Google and Sentry (no DSN at build).
- Other browsers, performance, build time, the amount of JavaScript shipped, the development server.

## Amendments

<!-- Empty until the port starts. Each change after that: date, what changed, why. Never change a criterion to fit a result. -->

### Amendment 1, 23 December 2026: a state at the end of the post; a stronger w-avatar-square

Written after the hosted runs [51205082803](https://github.com/farisbasha/rewrite-anything/actions/runs/51205082803) (web proof) and
[51205088344](https://github.com/farisbasha/rewrite-anything/actions/runs/51205088344) (planted defects), before any run of the
changed flow or script. No criterion changes: no waiver, no ignore rule, pixel budget = the original's noise floor, `failOn: any`.

- **New state `post-footer`** (flow.json): the post `/posts/a-brief-history-of-typography` scrolled to its end by four page-down
  key presses (Space on the page), so the first viewport shows the post's footer: the date, the three tags and the author line.
  Why: w-no-tags was missed (DEFECTS.md) because the tag list is below the first viewport of `post` on both devices, and the judge
  reads the first viewport only. One scroll offset cannot show the footer on both devices (the phone's page is about 330 dp taller
  than the desktop's, and the flow's `scroll` fails when the page stops short), so the state presses the key until the page
  stops; the last presses do nothing on either device. The proof now has **17 states, 34 results**, and its pass criterion is
  34 of 34. The flow is no longer the same file as `gatsby-to-nextjs`'s (that pack is not changed).
  Expected: w-no-tags caught on `post-footer`, both viewports (pixels; structure: one list and three links fewer).
- **w-avatar-square** (mutants.sh): the defect is still "the avatar without its round corners", now planted as both of the
  original style's `border-radius: 50%` lines removed (the wrapper's and the image's inside it). Why: since the port puts the
  avatar's class on the `<picture>` (images.07), removing only the wrapper's rounding left the image round, and only the phone
  saw its 1 px border squared (DEFECTS.md). Expected: caught on every state with the sidebar, both viewports.
- The other nine defects and their text are unchanged. The scoring of DEFECTS.md (a defect counts only by the failures it adds
  to the unchanged port's row) is unchanged.
