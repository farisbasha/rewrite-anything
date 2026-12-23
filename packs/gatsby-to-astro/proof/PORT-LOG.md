# Port log: gatsby-to-astro

The lumen blog (Gatsby 5.14.6, `e112818`) to Astro 7.5 as a static site. Written while porting, in the order things happened.

## What I read

- The original at the pin: `gatsby-config.ts`, `gatsby-node.ts`, `gatsby-browser.ts`, `gatsby-ssr.ts`, `internal/gatsby/*`
  (`create-pages`, `on-create-node`, `on-render-body`, `wrap-root-element`, the queries), `src/templates/*`, `src/components/*`,
  `src/hooks/*`, `content/config.json` and the markdown. Not read: lumen's own Astro commits after the pin (`0a33000` onwards).
- This repository: `packs/gatsby-to-nextjs` (its PREREG, port log, rules and the Next.js port's `scripts/markdown.mjs` for the
  markup of gatsby-remark-autolink-headers), `docs/web-proofs.md`, `harness/contrib/pack*.md`.
- Astro's documentation pages quoted in each mapping's front matter (migrating from Gatsby, routing, configuration reference,
  pages, content collections, upgrade to v6, directives, framework components, client-side scripts, images, environment
  variables, @astrojs/sitemap, the RSS recipe).

## Log

1. Pre-registration merged before the port (#927). The original side is the one of `gatsby-to-nextjs`: same pin, same
   `build-original.sh` with `UV_THREADPOOL_SIZE=1`, same `flow.json`.
2. The original's components were kept as React components (`@astrojs/react`). The theme switch sits inside `SidebarAuthor` and
   inside `Post`, both static. A React parent rendered without a directive cannot hydrate a child, so both parents became `.astro`
   components and only `<ThemeSwitcher client:load />` is an island. -> islands.07
3. `wrapRootElement` provided the diesel theme atom to the switch and to `Layout` (whose effect set the class on `<html>`). With
   islands there is no shared provider: the switch's hook reads and writes the same localStorage key and sets the class itself.
   -> islands.05
4. `npm install` on Node 22.23.1: Astro 7.5.3 refuses to run ("Node.js v22.23.1 is not supported by Astro! ... >=22.23.4").
   Built with Node 22.24.0; the hosted runners take the newest 22. -> pre-port.08
5. First build: "`markdown.remarkPlugins` ... run on the `unified` processor from `@astrojs/markdown-remark`, which is no longer
   installed by default now that Sätteri is the default Markdown processor". The port needs remark plugins (autolink headers,
   image paths), so `@astrojs/markdown-remark` 7.4.0 is a dependency. -> plugins.07
6. lumen writes four post images as `![...](/image.jpg)`: gatsby-remark-images resolves it next to the markdown. Astro would read
   it as a file of `public/`. A remark plugin turns `/x` into `./x` before Astro's image step. -> images.05
7. gatsby-remark-autolink-headers gives every heading an id, `position:relative;` and an anchor link with an aria-label; Astro's
   pipeline writes only the id. Ported as part of the same remark plugin, with the plugin's own style and script in `<head>`.
   -> pages.10
8. CSS modules: Vite's `localsConvention: 'camelCaseOnly'` exports `.sidebar-author` as `sidebarAuthor`, as gatsby-plugin-sass
   did, so the original's `import * as styles` lines work unchanged; `@use "src/assets/styles/..."` resolves with the project
   root in `scss.loadPaths`. -> plugins.05
9. Build on Fida's Mac (Node 22.24.0, `TZ=UTC`): 28 pages (the 26 of `createPages`, `404.html`, `rss.xml`), the sitemap, the
   avatar as AVIF, WebP and PNG at `/_astro/`, the two distinct post images as full-size WebP. The index lists "Exploring the Depths
   of Innovation" before "The Quantum Leap in Digital Architecture", the original's order with one libuv thread.
10. First hosted web run [51158931480](https://github.com/farisbasha/rewrite-anything/actions/runs/51158931480) (branch
    `astro/gatsby-port`, `fail_on=none`): **0 of 32**. Every state with the sidebar: the title and everything below the avatar is
    8 dp lower (9 on the phone). gatsby-plugin-image's wrapper is `display: inline-block; vertical-align: top`; Astro's `<img>`
    sits on the text baseline and adds the descender space under it. -> images.06
11. Same run, posts and pages: the markdown images are drawn at their full height (5753 x 3828 attributes, width capped by CSS),
    so the text after them is pushed off the screen. gatsby-remark-images wrapped them in a block of at most 960 px at their aspect
    ratio; Astro writes a bare `<img>` with the file's size and drops classes set on the markdown image node. Styled through a
    wrapper class (`.markdown img`). -> images.06
12. Same run, structure: the avatar link of the original is named by the text of its `<noscript>` copy (`<picture><source
    type="image/avif" ...`), and the original has two more image elements (the sizer and the main image) and a placeholder box;
    the port's `<Picture>` has one image and no text. This is gatsby-plugin-image's own markup, with Gatsby's image addresses in
    it. Not copied into the port: astro:assets writes other addresses, and a port that writes Gatsby's markup by hand is not a
    port to astro:assets. Recorded as a difference the structure check sees on every page with the sidebar. -> images.07
13. Same run, the three navigation states: "Navigated to John Doe" (and the post's and the tag's title) is in the original and
    not in the port. Gatsby's route announcer speaks after a client-side navigation; with plain `<a>` links every navigation is a
    full load, which a screen reader announces by the page title, and there is no announcer element. -> pages.11
14. Second hosted web run [51167249325](https://github.com/farisbasha/rewrite-anything/actions/runs/51167249325), after entries
    10 and 11: still **0 of 32** (report in `results/`), but the pixel check now passes 21 of 32 (it failed all 32). Structure
    fails 26: the avatar markup (entry 12) on every page with the sidebar, the route announcer (entry 13), and `aria-current` on
    links to the current page, which Gatsby's Link writes on every such link (now added by the layout, run 51176269542).
    The remaining pixel failures are the post images (another encoder and other widths than gatsby-plugin-sharp) and the image link
    gatsby-remark-images adds around each markdown image (`linkImagesToOriginal`), not ported.
15. Hosted run [51176269542](https://github.com/farisbasha/rewrite-anything/actions/runs/51176269542) (`aria-current`): still
    0 of 32; the `aria-current` findings are gone. Three more causes found in its findings: (a) on the two pages with an image in
    the first viewport, the original has a link around the image (gatsby-remark-images' `linkImagesToOriginal`, on by default)
    and the port has none, so the matcher paired the original's image link with the port's avatar link and reported the whole
    page out of order (390 and 460 dp); (b) the avatar's border was drawn on the `<img>`, where the original draws it on the
    wrapper that GatsbyImage gives its `className` (the original's style `.photo { ... img { ... } }` is written for a wrapper);
    (c) the route announcer (entry 13). Ported: the image link, written around the rendered `<img>` by a small component
    (`components/markdown/Markdown.astro`) because Astro resolves image addresses after the markdown plugins -> images.08; the
    avatar class on the `<picture>` (`pictureAttributes`) with the image filling it -> images.07; a live region and an inline
    script that say "Navigated to <first h1>" when the page was reached by a link of the same site, never on a direct load or a
    reload, as Gatsby's RouteAnnouncer does after a client-side navigation -> pages.11 (rewritten: it said not to add one).
16. `mutants.sh` stopped after 8 of the 10 defects in run
    [51167417588](https://github.com/farisbasha/rewrite-anything/actions/runs/51167417588): `w-island-static` leaves the home page
    without a theme switch, so the capture's `click: button` found nothing and the script (`set -e`) ended. The script now writes a
    `capture-error` (or `build-error`) row with the end of the log and goes on, and its first row is the unchanged port (`none`), the
    baseline every defect is scored against (DEFECTS.md). The ten defects are unchanged.
17. Hosted run [51205082803](https://github.com/farisbasha/rewrite-anything/actions/runs/51205082803) (`59a3df3`): **0 of 32**
    (report in `results/`). Structure passes 8 of 32 (it passed 6): the announcer, the image links and the avatar border
    findings are gone; what fails is the avatar markup on the 12 states with the sidebar, on both viewports (images.07, known
    difference). Pixels pass 21 of 32 (phone 12, desktop 9): the four post states on both viewports and the two pages on the
    desktop differ inside the re-encoded markdown photograph (images.09, known difference), and the desktop tag list differs by
    9 px of text anti-aliasing in the counts, cause not confirmed. Console: 32 of 32. The states that pass structure are the four
    post states (no sidebar), and each shows the photograph, so no state passes both.
18. After run 51205082803, two causes looked into. (a) The markdown photograph: lumen's `gatsby-config.ts` gives gatsby-remark-images
    `maxWidth: 960`; gatsby-plugin-sharp 5.14's `fluid()` (read at its tag) writes widths 240, 480, 960, 1440, 1920 and the file's
    own width, `sizes="(max-width: 960px) 100vw, 960px"`, quality 50 (its default), and takes the wrapper's ratio from the smallest
    file (240 x 160 for the 5753 x 3828 photograph: 66.67 %, where the file's own ratio is 66.54 %; this is the 426.7 against 425.9 dp
    of entry 17). Astro 7.5.3's `getImage` takes `layout`, `width`, `widths`, `sizes` and `quality` from a markdown image's
    properties (`rehype-images.js` passes them through, `widths ||=` and `sizes ||=` keep given values), so the remark plugin now
    gives each markdown image those values, read from the file with sharp, and the box ratio as an inline `aspect-ratio`. Built on
    Fida's Mac (Node 22.24.0): the same widths in the `srcset`, the 960 file 960 x 639 as Gatsby's. The image link (images.08) now
    goes to the widest `srcset` entry, the full-size file, since `src` is the 960 one. -> images.09 (rewritten), images.08.
    (b) The desktop tag list (9 px): in the two captures of that run every tag link of the original is 1/64 px wider than the
    port's (109.391 against 109.375 for "Architecture (1)"). The original's JSX `{tag.fieldValue} ({tag.totalCount})` is four
    text nodes (React writes `<!-- -->` between them), the port's Astro template wrote one; Chrome measures each text node on its
    own. The list is now the original's JSX in a React component rendered on the server (no directive), for the tags and the
    categories. -> islands.08
19. Pre-registration amendment 1 (committed before the run): a state `post-footer` at the end of the post, and w-avatar-square
    planted on both of the avatar's `border-radius` lines. Hosted run
    [51279064711](https://github.com/farisbasha/rewrite-anything/actions/runs/51279064711) (`302d22e`, 17 states): **3 of 34**
    (report in `results/`). Pixels pass 25 of 34 (phone 13, desktop 12): the tag list passes; what fails is inside the photograph
    only (desktop 1 to 29 px, phone 970 to 6,796 px; the photo boxes match the original's to 1/64 px). Structure 10 of 34 (the
    avatar markup on the 12 states with the sidebar, both viewports, images.07), console 34 of 34. Passing all three:
    `post-footer` on both viewports and `post-no-tags` on the desktop (its photograph is below the first viewport there).
    The same port judged by the judge of PR #971 (link names from `alt`, never from `<noscript>`): run
    [51276172993](https://github.com/farisbasha/rewrite-anything/actions/runs/51276172993), structure still fails the same 24
    results; the link findings are gone, GatsbyImage's sizer image (`aria-hidden`, `role="presentation"`) still counts as an image.
    Planted defects, run [51279071063](https://github.com/farisbasha/rewrite-anything/actions/runs/51279071063) (same commit):
    9 caught by a comparator (w-no-tags now on `post-footer`, w-avatar-square on both viewports), 1 by the capture stopping,
    none missed (DEFECTS.md).
20. Pre-registration amendment 2 (committed before the rig): the API proof of every address, with `gatsby-to-nextjs`'s address list
    and normaliser copied unchanged (same original, same pin), and a rig under `examples/api-gatsby-to-astro/` (the same static
    host for both sides; the port built in its image on Node 22.24). First hosted run
    [51310289854](https://github.com/farisbasha/rewrite-anything/actions/runs/51310289854): 1 of 103 (`/sitemap-index.xml`). The
    sitemap's 27 entries were the same addresses but without `<changefreq>daily</changefreq><priority>0.7</priority>`, which
    gatsby-plugin-sitemap's default `serialize` writes; `@astrojs/sitemap` takes both as options. -> plugins.01. Second run
    [51317863087](https://github.com/farisbasha/rewrite-anything/actions/runs/51317863087) (`7312d30`): **2 of 103** (both
    sitemaps), 2 close (the two unknown addresses: 404 on both sides, facts differ), 99 fail: 45 answer 404 on the port (the 35
    resized images at Gatsby's `/static/<md5>/<digest>/` addresses, images.03; the manifest, the favicon and 8 icons:
    gatsby-plugin-manifest is not ported), 53 pages whose facts differ (every page names the avatar, whose image addresses differ
    by images.03; the run's exchanges keep only the first 4,000 characters of a body, so whether anything else differs was not
    read out), and the feed (`@astrojs/rss` writes other namespaces than gatsby-plugin-feed's `rss` package). Noise floor 0 of 103.
    Planted API defects: a-tag-path did not build as first written (`encodeURIComponent` in a route parameter) and is planted as the
    raw tag instead, which is served URL-encoded, as registered; a-sitemap-no-tags was re-anchored after the sitemap change.

21. Keeping the original's addresses (API ledger run [51323877167](https://github.com/farisbasha/rewrite-anything/actions/runs/51323877167),
    2 of 103). Built both sides on Fida's Mac and compared every address whole, past the run's 4,000-character limit (that first
    build of the original was in the Mac's time zone, so every date was a day late; those lines were set aside, and the original
    was rebuilt with `TZ=UTC`, as the runners build it, for the feed): besides the 45 missing files, the pages differed
    only in the manifest's head links, the avatar markup and addresses, and the markdown images and social image; the feed's item
    HTML differed only in the image markup (Astro's HTML for the rest of each post was the same as gatsby-transformer-remark's).
    The port now makes Gatsby's files with Gatsby's pipeline: `src/lib/gatsby/images.mjs` (gatsby-to-nextjs's, copied unchanged)
    on sharp 0.32.6 as the original's lockfile has it, run by an integration (`integrations/gatsby-assets.mjs`) before the build;
    the remark plugin writes gatsby-remark-images' HTML; the avatar is GatsbyImage's server markup; the social image is the
    `publicURL` copy; the manifest, the favicon and the icons are gatsby-plugin-manifest's; the feed is built with `rss` 1.2.2 as
    gatsby-plugin-feed does. astro:assets is no longer used. -> images.10 to images.13,
    plugins.02, plugins.04
22. First hosted run of that port, [51331640414](https://github.com/farisbasha/rewrite-anything/actions/runs/51331640414): 88 of
    103. Every image file, icon and the manifest passed byte for byte on Linux; the 12 pages with a markdown image and the feed
    failed: the feed showed `<img src="/image.jpg">` and no heading anchors, so no remark plugin had run. A remark plugin added by
    the integration with `updateConfig({ markdown: { remarkPlugins } })` in `astro:config:setup` was not applied to the content
    collections. The plugin is now in `astro.config`'s `markdown.remarkPlugins`, with an options object the integration fills in
    before the markdown is read. -> images.10
23. Second run, [51334377539](https://github.com/farisbasha/rewrite-anything/actions/runs/51334377539): 102 of 103, only the feed.
    The image HTML was there but without gatsby-remark-images' line breaks and indentation: @astrojs/markdown-remark 7.4 runs
    `rehype-raw` after the user's rehype plugins (`dist/index.js`), so every raw HTML string is parsed and written again. The
    remark plugin now puts the string in a comment (base64), which that step keeps as written, and the page and the feed put it
    back (`restoreGatsbyHtml`). Third run, [51336009225](https://github.com/farisbasha/rewrite-anything/actions/runs/51336009225)
    (`5a943f1`): **103 of 103**, no finding, noise floor 0 of 103, no waiver. -> images.10

24. Web proof of the same port, run [51334400418](https://github.com/farisbasha/rewrite-anything/actions/runs/51334400418)
    (`8bc9b25`): 30 of 34 (was 3 of 34): pixels 34 of 34 at 0 px and the avatar's structure pass now that both sides have the same
    markup and files. Four results had one extra box, the size of the markdown photograph: gatsby-remark-images' `gatsby-browser.js`
    (`onRouteUpdate`, also called after the first render) sets the blurred placeholder to `opacity: 0` once the image has loaded,
    and the port had no such script. Ported as an inline script at the end of `<body>`. Run
    [51341639844](https://github.com/farisbasha/rewrite-anything/actions/runs/51341639844) (`ffa0023`): **34 of 34**. -> images.10

## Turned into rules

- islands.07: from entry 2
- islands.05: from entry 3
- pre-port.08: from entry 4
- plugins.07: from entry 5
- images.05: from entry 6
- pages.10: from entry 7
- plugins.05: from entry 8
- images.06: from entries 10 and 11
- images.07: from entries 12 and 15
- pages.11: from entries 13 and 15
- pages.04: from entry 14
- images.08: from entry 15
- images.09: from entries 17 and 18
- images.08: link to the widest entry, from entry 18
- islands.08: from entry 18
- plugins.01: changefreq and priority, from entry 20
- images.10, images.11, images.12, images.13, plugins.02 (the rss library), plugins.04: from entries 21 to 24
