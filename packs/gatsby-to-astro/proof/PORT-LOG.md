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
