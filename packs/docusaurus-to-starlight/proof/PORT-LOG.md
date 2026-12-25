# Port log: docusaurus-to-starlight

Written while porting the Testing Library docs (testing-library/testing-library-docs at 1f73e6ed, Docusaurus 2.0.1) to
Astro 7.5 with Starlight 0.43. Builds of the port ran on a lane build Mac (Node 22.24.0) and on the hosted runners; nothing
was built on the lane's own machine.

## What I read

- The original at its pin: `docusaurus.config.js`, `sidebars.js`, `package.json`, `package-lock.json` (Docusaurus 2.0.1, React
  16.13.1, MDX 1.6.22, npm-to-yarn 1.0.1), `src/pages/index.js`, `help.js`, `users.js`, `src/components/*`, `src/css/custom.css`,
  every file of `docs/` (scanned for front matter, JSX, admonitions, tabs, links) and `blog/`.
- The live site's HTML of three pages (testing-library.com, 23 December 2026) for how Docusaurus resolves `.mdx` links (entry 4).
- `@astrojs/starlight` 0.43.4 source (`dist/components/ThemeSelect.astro`, `ThemeProvider.astro`, `LastUpdated.astro`,
  `Footer.astro`, `SocialIcons.astro`, `dist/utils/routing/types.d.ts`), Starlight's docs (sidebar, asides, tabs, overrides, route
  data), Astro's `trailingSlash` and content collections docs.
- This repository: `harness/contrib/pack*.md`, `docs/web-proofs.md`, `packs/gatsby-to-astro` (content fetched at the pin by
  `build-port.sh`), `packs/remix-to-react-router7` (PREREG, scout branch).

## Log

1. The docs plugin builds an address from the folder and the `id` front matter, not the file name:
   `docs/guides-using-fake-timers.mdx` (`id: using-fake-timers`) is `/docs/using-fake-timers` (sidebars.js names it by id);
   `docs/intro.mdx` has `slug: /` and is `/docs`. Starlight's loader takes the file path. The converter writes `slug` for every
   page (`addresses.01`, `addresses.02`).
2. File names with capitals (`example-findByText.md`, `example-react-hooks-useReducer.mdx`) keep their case in Docusaurus
   addresses; Starlight lower-cases a slug it derives from a path. An explicit `slug` keeps the case
   (`dist/docs/example-findByText/index.html` in the build) (`addresses.03`).
3. Docusaurus links have no trailing slash (`themeConfig` has no `trailingSlash`); Astro is set to `trailingSlash: 'never'` so
   Starlight's links (sidebar, previous/next) match (`addresses.04`).
4. `.mdx` links are written three ways in this site: relative to the file (`./api.mdx`), relative to the docs root from inside a
   sub-folder (`dom-testing-library/api-events.mdx` in `docs/user-event/v13.mdx`), and with a leading slash
   (`/guides-using-fake-timers.mdx`, `/docs/queries/about.mdx`). The live site's HTML shows all three resolved
   (`/docs/using-fake-timers`, `/docs/queries/about`, `/docs/user-event/intro`). A first converter that only tried the leading-slash
   path from the file's folder left two `.mdx` links unresolved; the converter now tries the file's folder, then the docs root,
   and for a leading slash the docs root, then the site root (`links.01`, `links.02`, `links.03`).
5. Admonitions: the site uses `note`, `tip`, `info`, `caution`, `warning`, two with a custom title on the same line
   (`:::caution End of life`, `:::tip input type password`), two indented inside lists. Starlight has `note`, `tip`, `caution`,
   `danger` and writes a title as `:::caution[End of life]`. `info` and `warning` keep their label as the title (`:::note[info]`,
   `:::caution[warning]`) (`admonitions.01`, `admonitions.02`).
6. Tabs: 14 pages use `<Tabs values={[...]} defaultValue groupId>` with `<TabItem value>`; Starlight's `<Tabs syncKey>` takes
   the label on each `<TabItem label>` and always opens the first tab. Every `defaultValue` in this site is the first value, so the
   first tab is the same (`tabs.01`, `tabs.02`).
7. `npm2yarn` code blocks (10 pages, remark plugin with `sync: true`) have no Starlight equivalent: the converter writes npm and
   Yarn tabs synced by `syncKey="npm2yarn"`, the Yarn command produced by npm-to-yarn 1.0.1, the version the original's lockfile
   holds (`npm2yarn.01`). First version wrote the npm2yarn tabs before converting the Docusaurus tabs, so the tab converter
   stripped the `syncKey`; the order was swapped.
8. Only pages with tabs need MDX: the other 90 are written as `.md`, where raw HTML, HTML comments and braces are safe. In the
   `.mdx` pages, MDX 3 reads `{` as an expression and refuses `<!-- -->`: braces in prose are escaped and comments become
   `{/* */}` (`mdx.01`). JSX style objects on raw HTML (`style={{marginLeft: 36}}`, three places) become CSS text (`html.01`).
9. Two sidebars (`docs`, `recipes`): Starlight has one. Both go into Starlight's sidebar as top groups and a route middleware
   keeps only the group of the current page; a page in neither (for example `example-drag`) has no sidebar, as in Docusaurus.
   Previous/next links are recomputed inside the kept sidebar (`sidebar.01`).
10. Categories: Docusaurus 2 starts every category collapsed (`sidebarCollapsed` defaults to true) unless `collapsed: false`;
    the shorthand `{ Label: [ids] }` is a collapsed category too. Starlight groups start open by default, so `collapsed` is
    written on every group (`sidebar.02`, `sidebar.03`).
11. The colour mode: Docusaurus has a one-click light/dark button; Starlight a three-way select. The port overrides
    `ThemeSelect` with a button carrying Docusaurus's title text and storing the choice under Starlight's key
    `starlight-theme`, which Starlight's inline ThemeProvider script reads before the next page paints (`theme.01`, `theme.02`).
12. "Last updated on 1/22/2026 by Brandon Zylstra": Docusaurus reads `git log` per file. A move keeps the history, so the build
    clones the pinned original with its history and the converter writes `lastUpdated` and the author into the front matter; a
    `LastUpdated` override prints the author and Docusaurus's numeric date (`pages.04`).
13. The brand: `custom.css` sets the primary and link colour per mode (`#1554b7` light, `#7fa8f1` dark) and the fonts (Source
    Sans Pro, IBM Plex Mono, loaded from the Google Fonts stylesheet of `stylesheets`). They become Starlight's accent and
    font variables and a `head` link (`theme.03`, `theme.04`).
14. The React pages (`/`, `/help`, `/users`) became Astro pages in `StarlightPage` with the original's markup, class names and
    CSS (its `custom.css` after the colour blocks). Slicing that file one line too late dropped a `.wrapper {` selector and the
    build failed in lightningcss ("Invalid token in pseudo element"); fixed (`pages.01`). `StarlightPage` always draws a page
    title, so the help and users pages use their own `<h1>` text as the title (`pages.05`).
15. Expressive Code has no `reason` grammar (3 blocks in the ReasonML pages); it falls back to plain text with a warning. Whether
    Docusaurus's Prism highlights them was not checked (not a web state). Not changed.
16. `docusaurus.config.js` cannot be loaded outside Docusaurus (it requires `@docusaurus/remark-plugin-npm2yarn`); the users list
    is read from its text as data (`pages.03`).

17. First web run of the port, 51394487154 (23 December): on the phone, 3 of 38 states were not captured. The flow named
    Starlight's menu button `starlight-menu-button button`; Starlight 0.43 draws `button.sl-menu-button` (a `popovertarget`
    button), so the click fell through to the page's `<h1>`. Selector fixed by PREREG amendment 3; nothing else changed.
18. First content run, 51399594880: **81 of 207** addresses with the same facts, noise floor 0 of 207. The causes, each fixed in
    the port and checked by rebuilding both sides on the build Mac and comparing the facts of all 207 addresses:
    - the site footer's link columns were drawn inside Starlight's footer slot as a `<div>`, so they counted as page content on
      124 pages; Docusaurus draws them in a `<footer>`, and so does the port now (`nav.02`);
    - Expressive Code took a file-name comment on a block's first line (`// src/__tests__/example.test.js`) as the block's title
      and removed the line (8 pages; `code.02`), took the `+`/`-` of `diff` blocks out of the code and removed their common
      indentation (5 pages; `code.03`), and replaced tabs by two spaces where MDX 1 has four (`code.04`);
    - `:::warning` is drawn by Docusaurus 2.0.1 as *danger* (legacy aliases in `theme/Admonition`: `warning` to `danger`,
      `important` to `info`, `success` to `tip`, `secondary` to `note`), not as a caution (`admonitions.03`);
    - links: Docusaurus resolves a `.mdx` link from the docs root before the file's folder (`intro.mdx` in
      `preact-testing-library/learn.mdx` is `/docs`, the root intro), and ends the file part at `.mdx` (`api-debugging.mdx/#prettydom`).
      The converter now runs Docusaurus's own algorithm (`replaceMarkdownLinks`, ported) instead of entry 4's guess
      (`links.01` to `links.03`). Relative links without an extension (`api-async#waitfor`, `../ecosystem-jest-dom`) leave
      Docusaurus absolute, because its `<Link>` resolves them against the page's address; the converter writes the same
      (`links.04`);
    - the route middleware of entry 9 also emptied the blog's own sidebar (StarlightPage `sidebar` prop); it now leaves a page
      alone when its sidebar is not one of the configured ones (`sidebar.01`);
    - blog posts lacked "· 6 min read" (Docusaurus's default reading time: reading-time 1.5.0, minutes rounded up) and the
      author's photo link (`blog.07`);
    - `/help` and `/users` set no title in the original, so their document title is the site's; StarlightPage took the visible
      title for it; `head` now keeps the original's (`pages.07`);
    - Astro markup lost the spaces around two links of `/help` written across lines (`{' '}` now), and `/opensearch.xml` ended in
      a newline the original does not have.
    Then 201 of 207 on the build Mac; the hosted run of that commit is in the proof README.
19. A local rebuild kept showing an old result after a change of the Markdown and Expressive Code settings: Astro's content layer
    caches rendered Markdown in `.astro/` and `node_modules/.astro/` between builds. Delete both before a build that checks a
    rendering setting (`per-unit.08`). Hosted builds start clean.
20. The six addresses still different are Starlight by design or a parser difference, each in `mappings/known-differences.md`: the
    page title as an `<h1>` inside the page (`/`, `/blog`, `/blog/archive`), Expressive Code dropping a block's trailing blank
    lines (`known.03`), MDX 1 reading `By*, query[All]By*` as emphasis where CommonMark does not (`known.04`), and the Algolia logo
    link of `/search` (`known.05`).

21. The first planted-defect run (api-mutants 51408807886) could not plant `heading-ids-changed`: Astro 7's default Markdown
    processor is Sätteri, and `markdown.rehypePlugins` needs the old `unified` processor (`@astrojs/markdown-remark`, not
    installed). The build stopped with that message. A Markdown plugin for this port is a Sätteri hast plugin
    (`markdown.processor: satteri({ hastPlugins })` from `@astrojs/markdown-satteri`); Astro's own heading-ids plugin keeps an id
    a plugin set before it (`satteri-processor.js`, `createHeadingIdsPlugin`). The defect is planted that way now (`links.05`).

22. 24 December, from `main` after #1082: content ledger run 51423747672, 201 of 207 with the same six findings
    (ledger entry `docusaurus-to-starlight/2026-12-23-51423747672`). Its report replaces the branch run's in `proof/results/`.
    Web run 51416809785 on the final port: all 38 states captured, phone structure 0 of 19 and pixels 0 of 19. The desktop
    pixels were not judged before the timeout (#1080). No rule came from this entry.

23. 25 December, issue #1177 (the content proof red on `main`). No drift: the first run from `main` (51423747672, `ab9993f`)
    and a later one (51694156937, `8094d50`) give the same six findings, the noise floor is 0 of 207 and the original and the
    port's base image are pinned. #1177 read the `title` fact the wrong way round: the original's is the empty one (`known.01`).
    Measured past the title: on `/blog/archive` the original starts `h3 #: 2018` ("December 29, 2018 - New Site"), the port
    `h3 #: 2019` ("April 25, 2019 - Testing Library Updates..."). Cause: Docusaurus 2.0.1's `BlogArchivePage`
    (`listPostsByYears`) groups the newest-first posts with `reduceRight`, so the oldest year comes first and each year keeps its
    posts newest first; the port listed the years newest first. Entry 20 put the whole of `/blog/archive` on `known.01`, which
    was wrong. Change: `archive.astro` sorts the years oldest first (`blog.05`). Rerun 51772379626 (branch
    `fix/1177-archive-year-order`): 201 of 207, the same six findings, noise floor 0 of 207; the `/blog/archive` excerpt now
    starts `h3 #: 2018` with "December 29, 2018 - New Site" on both sides and differs in the title (`known.01`). The judge
    shows the start of a page only, so the rest of that page is not checked by this rerun.

## Turned into rules

- addresses.01: from entry 1
- addresses.02: from entry 1
- addresses.03: from entry 2
- addresses.04: from entry 3
- links.01: from entry 4
- links.02: from entry 4
- links.03: from entry 4
- admonitions.01: from entry 5
- admonitions.02: from entry 5
- tabs.01: from entry 6
- tabs.02: from entry 6
- npm2yarn.01: from entry 7
- mdx.01: from entry 8
- html.01: from entry 8
- sidebar.01: from entry 9
- sidebar.02: from entry 10
- sidebar.03: from entry 10
- theme.01: from entry 11
- theme.02: from entry 11
- theme.03: from entry 13
- theme.04: from entry 13
- pages.01: from entry 14
- pages.03: from entry 16
- pages.04: from entry 12
- pages.05: from entry 14
- nav.02: from entry 18
- code.02: from entry 18
- code.03: from entry 18
- code.04: from entry 18
- admonitions.03: from entry 18
- links.04: from entry 18
- blog.07: from entry 18
- pages.07: from entry 18
- blog.05: from entry 23
- per-unit.08: from entry 19
- known.01: from entry 20
- known.03: from entry 20
- known.04: from entry 20
- known.05: from entry 20

## Not turned into rules

- Entry 15 (`reason` code blocks): a language of this site only; not on a compared state.
- The GitHub star button (`buttons.js`) and clipboard.js of `scripts`: the button shows a live star count; clipboard.js is not
  used by any page (Docusaurus 2 code blocks copy without it). Left out of the port.
