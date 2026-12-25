# Pre-registration: docusaurus-to-starlight

Written 23 December 2026, **before any line of the port exists**. The original's repository was read at its pin (files, sidebars,
config, the pages named below); nothing was built or captured yet. The scout run (the original captured against an unchanged copy
of itself on the hosted workflow, on an unmerged branch) comes after this file is committed; its run id and noise floor go into an
amendment.

Why this pair: Starlight (https://starlight.astro.build/) is Astro's documentation theme; a Docusaurus site moves to it to ship
less client JavaScript per page (`packs/wanted.yaml`, entry `docusaurus-to-starlight`). The move looks like copying `docs/` across,
but a documentation site is mostly addresses and links: Docusaurus builds each address from the file's folder and its `id` front
matter, keeps the file name's case, resolves a `.mdx` link from the file's folder and then from the docs root, draws its own
admonition types (`info`, `caution` with a custom title), `Tabs` and `npm2yarn` code tabs, two sidebars, a blog and React pages.
Starlight does each of these its own way, and every difference can break a link or drop a piece of meaning while the site still
builds. Starlight also looks different by design (its own header, sidebar, table of contents, fonts and colours): this proof
records that honestly instead of hiding it.

## Application

- Repository: https://github.com/testing-library/testing-library-docs
- Commit: 1f73e6ed196041116d5b924a375651c3c0344c5f (22 December 2026, "docs: add berktugates as a contributor for doc (#1632)")
- Licence: MIT, `LICENSE` at that commit (copyright 2019 Alex Krolick)
- What it is and who uses it: the documentation site of Testing Library, https://testing-library.com (DOM, React, Vue, Angular,
  Svelte and other Testing Library packages, user-event, jest-dom), the reference for packages downloaded about 109 million
  (`@testing-library/react`) and 134 million (`@testing-library/dom`) times in the week to 22 December 2026 (npm download API);
  the docs repository itself has 478 stars and 737 forks. Docusaurus 2.0.1
  (`package-lock.json` at the pin: `@docusaurus/core` 2.0.1, `@docusaurus/preset-classic` 2.0.1, React 16.13.1, MDX 1.6.22).
- Size: 114 documentation files (`.md` and `.mdx`) in two sidebars (`docs` with nested categories, `recipes`), 3 blog posts, 3
  React pages (`/`, `/help`, `/users`), the 404 page; 19 states compared at 2 viewports (38 results) in the web proof, and every
  address the original's build answers in the content proof (below).
- Candidates you looked at and why you did not use them:
  - immerjs/immer `website/` (MIT, about 29,000 stars, Docusaurus 2.4, English and Chinese): no admonition and no code tabs in
    its docs, which are the heart of this move.
  - facebook/metro `website/` (MIT, about 5,700 stars, Docusaurus 3.10): admonitions but no tabs, and it builds through Meta's
    internal preset (`docusaurus-plugin-internaldocs-fb`).
  - facebook/yoga `website/` (MIT, Docusaurus 3.6): its pages embed a playground that needs the Yoga WebAssembly build of the
    whole C++ repository.
  - mrousavy/nitro `docs/` (MIT, about 2,000 stars, Docusaurus 3.10): admonitions and tabs, but a Mermaid theme, an Open Graph
    image plugin (satori, sharp) and a swizzled `DocItem`; a good second application later.
  - wix/Detox `website/` (MIT, about 12,000 stars, Docusaurus 2.3): versioned docs (19.x, 20.x), tabs, admonitions, a blog;
    about 300 pages over three versions, too large for a first application; the best candidate for a second one (versions).
  - apify/apify-cli `website/` (Apache-2.0): 13 doc versions on a private theme package (`@apify/docs-theme`).
  - algolia/docsearch `packages/website` (MIT, Docusaurus 3.10): built from the monorepo's own workspace packages with Bun.
  - reduxjs/reselect: its docs build only inside the combined Redux site (its `netlify.toml`).
  - The Docusaurus `classic` starter template: a template, not a site people use; no code tabs.
  - No Starlight version of this site exists (testing-library.com is Docusaurus at the pin); no public port is read.

What of the move it exercises, and what it does not:

| Part of the move | Here |
|---|---|
| Addresses from folder + `id` front matter (`guides-using-fake-timers.mdx` with `id: using-fake-timers` is `/docs/using-fake-timers`), `slug: /` (the intro is `/docs`), mixed-case file names (`/docs/example-findByText`) | `docs/`, `sidebars.js` |
| Links to `.mdx` files, resolved from the file's folder and then from the docs root (`dom-testing-library/api-events.mdx` written inside `docs/user-event/`), heading fragments, reference-style links | most pages |
| Admonitions `note`, `tip`, `info`, `caution`, `warning`, with and without a custom title (`:::caution End of life`, `:::tip input type password`), indented ones inside lists | 15 pages |
| `Tabs`/`TabItem` with `values`, `defaultValue` and `groupId`; `npm2yarn` code blocks (remark plugin, `sync: true`) | 14 + 10 pages |
| Code blocks with languages (`js`, `jsx`, `ts`, `html`, `bash`, `diff`...) and titles | most pages |
| Two sidebars (`docs`, `recipes`) with nested categories, `collapsed: true/false`, `sidebar_label` | `sidebars.js` |
| A blog (3 posts, date addresses `/blog/YYYY/MM/DD/slug`, authors from front matter) | `blog/` |
| React pages with the site layout (`/`, `/help`, `/users`) and their CSS | `src/pages`, `src/components`, `src/css/custom.css` |
| Light and dark colour modes with a toggle (`colorMode`, `respectPrefersColorScheme`), brand colours per mode | `docusaurus.config.js`, `custom.css` |
| "Last updated on ... by ..." from the git history (`showLastUpdateTime`, `showLastUpdateAuthor`), "Edit this page" links | `docusaurus.config.js` |
| Algolia DocSearch button and dialog | `themeConfig.algolia` |
| **Not exercised** | versioned docs, i18n, docs plugin instances, swizzled theme components, `@theme/CodeBlock` imports, live code blocks, Mermaid, MDX partials, client redirects, Docusaurus 3 and MDX 2/3. The pack's rules for these come from the Starlight and Docusaurus guides only and are marked *docs only*. |

## Proof kind and setup

Two proofs of the same port, both on GitHub-hosted runners (shared machine rules of this lane: no local Chrome, no local build):

1. **Web proof** (`harness/contrib/pack-web.md`), the hosted workflow "Web proof (hosted)": both sides are static builds served
   as files by the capture's static host, captured with the image's Chrome.
2. **Content proof** (an API proof over the static files, as `examples/api-gatsby-to-astro`): every address the original's build
   answers, asked of both builds served by one static host; status, content type and the body, an HTML page reduced to the
   content facts listed under "What will be compared". This is where a docs move breaks things that a screenshot of the first
   screen does not show.

- Setup: `examples/testing-library-docs/`. `build-original.sh` clones the repository at its pin **with its history** (the
  "Last updated" lines come from `git log`), runs `npm ci` with the pin's own `package-lock.json` (no install scripts) and
  `docusaurus build`. The port's build gets the same content folders (`docs/`, `blog/`, `static/`) from the same pin, as a real
  move keeps its content and its history, and converts them with the port's own code; the conversion is part of the port.
- Data: the site has none beyond its files. External resources stay as the original has them on both sides (the Google Fonts
  stylesheet, `buttons.js`, clipboard.js, gtag): the capture runs with network access, so both sides load them alike; the GitHub
  star button sits in the footer, below the first screen.
- Clock: the default frozen page clock (2 March 2026 12:00 UTC). The "Last updated" dates are the pin's commit dates, fixed.
- Viewports: `galaxy-a22-5g` (phone, 384 x 762) and `desktop-1280`; light mode by default (Chrome's default colour scheme), dark
  mode in the two dark states.
- `pageChecks.console` on.
- Target: Astro (newest 7.x when the port is written) with `@astrojs/starlight` (newest 0.x), static output, its Pagefind search,
  its `Tabs`/`TabItem` and asides. Component overrides only where the original's behaviour needs them (see "Rules for the port").
- Controls the flow uses on both sides, fixed now so one `flow.json` drives both: text taps (`tap`) for sidebar groups, tabs and
  links; for icon buttons a `click` on a selector list naming both sides' controls (Docusaurus `.navbar__toggle`,
  `.DocSearch-Button`; Starlight `starlight-menu-button button`, `site-search button`), and for the colour mode the toggle's
  title, `button[title^="Switch between dark and light mode"]`, which the port's toggle must carry. A state that needs the phone
  menu clicks `.navbar__toggle, starlight-menu-button button, main h1`: the capture clicks the first *visible* match in document
  order, which is the menu button on the phone and the page's `<h1>` (a click that does nothing) on the desktop, where the
  sidebar is already shown.

## What will be compared

### Web proof: 19 states x 2 viewports = 38 results

Every state starts in a new browser with no stored theme.

| Id | Request or state | How it is reached | Why it matters |
|---|---|---|---|
| home | the home page | load `/` | the React home page with the site's header (logo, title, Docs, Examples, Help, Blog) |
| docs-intro | the docs index | load `/docs` | `slug: /`; the `docs` sidebar: Getting Started open, Core API collapsed (`collapsed: true`), Frameworks open |
| sidebar-expanded | a collapsed sidebar group opened | `/docs`, phone menu (see above), tap Core API | the collapsed category and its three subgroups (Queries, User Actions, Advanced) in order |
| admonition | an admonition with a custom title | load `/docs/user-event/v13` | `:::caution End of life` near the top: type, title, body with links |
| link-followed | an in-content link to another file | `/docs/user-event/v13`, tap `user-event@14` | a `.mdx` link written from the docs root inside a sub-folder (`user-event/intro.mdx`) must reach `/docs/user-event/intro` |
| code-tabs | code tabs, default tab | load `/docs/vue-testing-library/examples` | `Tabs` with `values`, `defaultValue="js"`, `groupId`; the first code block (`html`) |
| tab-switched | the other tab chosen | same, tap TypeScript | the tab changes the code shown |
| npm2yarn | `npm2yarn` tabs | load `/docs/react-testing-library/intro` | the remark plugin's npm and Yarn tabs around a `bash` block |
| code-language | code blocks with languages | load `/docs/dom-testing-library/example-intro` | highlighted `js` blocks |
| fragment | a heading address | load `/docs/queries/byrole#hidden` | the page opens at the heading whose id is `hidden` (heading ids kept) |
| case-address | an address with capitals | load `/docs/example-findByText` | the file name's case is part of the address |
| id-address | an address from the `id` front matter | load `/docs/using-fake-timers` | the file is `guides-using-fake-timers.mdx` |
| recipes-sidebar | the second sidebar | load `/docs/recipes` | the `recipes` sidebar (Examples, Help) instead of `docs` |
| dark-theme | dark mode | `/docs`, phone menu, tap the colour-mode toggle | the dark colours (`custom.css` per mode) |
| dark-kept | dark mode kept | as dark-theme, then load `/docs/queries/about` | the choice is stored and read on the next page load |
| search-closed | the search dialog opened and closed | `/docs`, click the search button, press Escape | the dialog closes and leaves the page as it was |
| blog-post | a blog post | load `/blog/2019/03/17/code-blocks` | the date address, title, author, body |
| help | a React page | load `/help` | the page's own layout and CSS inside the site's header and footer |
| not-found | an unknown address | load `/docs/no-such-page` | the site's 404 page |

### Content proof: every address of the original

The list is written once from the original's build (`build/**/*.html` minus nothing, plus `sitemap.xml`, the blog feeds and
the files of `static/`) and committed with the rig; every address is asked of both sides. For each address: the status and the
content type; a text body (XML, the feeds) whole; a file by its SHA-256; an HTML page reduced to these facts, in document order:

- the page title (`<h1>`) and the document `<title>`;
- every heading of the content: level, `id`, text;
- every link of the content: text and target, the target written as an absolute path (`/docs/x#y`; a trailing slash and an
  `index.html` dropped on both sides alike);
- every code block of the content: its language and its text; a code block's title;
- every admonition of the content: the label a reader sees (case ignored) and its text;
- every tab group: the tab labels in order and the one selected first;
- the sidebar: every entry in order with its depth, label, target and whether its group starts open;
- the rest of the content's text, block by block.

What is "the content" and "the sidebar" on each side is named by one selector per side in the rig's normaliser (Docusaurus:
the doc's `article`; Starlight: `.sl-markdown-content` and the page title), written once and the same for every page.

## Pass criteria

- **Web proof**: every one of the 38 results passes the structural compare and the replica (pixel) compare at the project's
  default thresholds, with the budget measured from the original against itself, and the console check. No waiver, no ignore
  rule, no hand-typed tolerance; a state that is not captured fails. **Expected now, before any result: most or all of the 38
  fail**, because Starlight draws its own header, sidebar, table of contents, typography and colours, by design. The port does not
  restyle Starlight to look like Infima: the failures are recorded as they are, each kind explained once with evidence
  (`mappings/`, known differences), never waived.
- **Content proof**: every address passes at the default comparison with no waiver: same status, same type, same facts. A
  missing address, a changed heading id, a link to another target, a lost code language, a lost admonition label or a changed
  sidebar order fails it.
- The noise floor (the original against its own second capture, and two builds of the original for the content proof) is 0;
  if it is not, the cause is fixed in the setup (clock, order, build-time values), never in a threshold.
- Each capture of the original shows what the row above says (checked by opening the screenshots of the scout run); a state that
  shows a blank page, the 404 page or the wrong page where its row expects something else is reported as not covered.
- The port: Astro + Starlight, no Docusaurus package, the content converted by the port's code from the pinned content folders;
  every address of the original answered at the same path and case.
- At least ten planted defects, written now (below), each going into a fresh copy of the finished port one at a time, scored
  from a hosted run against an unchanged control copy judged the same way (`scripts/web-proof/score-defects.mjs`, #999): a defect
  is caught only through failing results the control does not have; one whose failures the control already has is "already
  failing in control", not caught.
- The proofs that count are the hosted runs on `main`. Each proof passes or is recorded as failed with its numbers.

Planted defects, fixed before the port (expected web state, expected content-proof finding):

| Id | Defect | Web: state expected to show it | Content proof |
|---|---|---|---|
| admonition-type-lost | the converter writes every `caution` as `note` (default title) | admonition, if the control passes it; else already failing in control | caught: the label on every page with a caution |
| admonition-title-lost | a custom admonition title dropped (`:::caution End of life` becomes `:::caution`) | admonition, as above | caught |
| sidebar-order-changed | two entries of Getting Started swapped | docs-intro, sidebar-expanded, as above | caught: the sidebar of every `docs` page |
| sidebar-collapsed-lost | Core API drawn open | docs-intro, as above | caught: "starts open" of that group |
| heading-ids-changed | heading ids written by another slugger (backticks kept: `` `hidden` `` becomes `hidden-1`... any change) | fragment: the page does not open at the heading | caught: the ids, and every link to them |
| broken-internal-link | `.mdx` links resolved from the file's folder only (not from the docs root) | link-followed: the 404 page | caught: the link targets |
| code-language-lost | the language of every code block dropped | code-language, code-tabs, as above | caught |
| tab-default-changed | `defaultValue` ignored (the first tab is chosen) | code-tabs only if the first tab differs from the default (here it does not: expected missed on the web) | missed: the first-selected tab is the same here (expected missed) |
| address-case-lost | file names lower-cased in the addresses | case-address: the 404 page | caught: the address is missing |
| id-address-lost | the `id` front matter ignored (the file name is the address) | id-address: the 404 page | caught |
| theme-not-kept | the colour-mode toggle does not store the choice | dark-kept: light again | none: the content proof reads HTML only (expected missed) |
| not-found-default | the site's 404 page replaced by Astro's default | not-found | caught only through the 404 body |

Rules for the port: written from this pack's files, the original's source (content, `docusaurus.config.js`, `sidebars.js`,
`src/`), the Docusaurus 2 and Starlight documentation and the HTML the built original sends. No coordinate, size, colour or text
value is taken from the original's captures or from a judge's output. Values the original's source carries are allowed: the brand
colours of `custom.css`, the theme's own texts (for example the colour-mode toggle's title), the sidebar labels. The port keeps
Starlight's look; it overrides a Starlight component only to keep a behaviour of the original (two sidebars, a one-click colour
toggle, the footer links, the "by" author of "Last updated"). The whole port is written before anything is compared; the numbers
of the first complete run are kept as they are. Every place where the pack was wrong or silent is logged in `PORT-LOG.md`. No
change to a comparator, a tolerance, the flow, the address list or these lists after the port starts, except as a dated amendment
below.

## Not compared

- The look of Starlight against Infima as a pass: expected to fail (above) and explained, not compared away.
- Below the first screen in the web proof (the capture is the first viewport); the content proof reads whole pages.
- The `/blog` list and the `new-org` post on screen (an author photograph from avatars0.githubusercontent.com) and `/users` on
  screen (27 company logos): in the content proof as facts and file hashes only.
- The document head beyond `<title>` (meta, Open Graph, `<link>` tags), the sitemap's `lastmod`, HTTP headers other than the
  content type.
- Search results (the Algolia index is online and changes; Pagefind's index is built from the port): only the dialog opening and
  closing.
- The exact wording of Starlight's own interface strings ("On this page", "Previous", "Next", "Edit page"): part of the expected
  web failures; in the content proof only the content and the sidebar are compared.
- Hover and focus styles, scrolling, animations, other browsers, print, the development server, Docusaurus 3, MDX 2 or 3,
  versioned docs, i18n.

## Amendments

<!-- Empty until the port starts. Each change after that: date, what changed, why. Never change a criterion to fit a result. -->

1. **23 December 2026, after the port's first web run was started (51394487154) and before any content-proof comparison had
   run.** (a) The blog feeds (`/blog/rss.xml`, `/blog/atom.xml`, `/blog/feed.json`) embed each post as the theme renders it (for
   Docusaurus: its hashed class names, Prism's token spans and the heading anchors). For the reason the pages are reduced to facts,
   the HTML inside `content:encoded`, `<content type="html">` and `content_html` is reduced by the same page facts; every other part
   of a feed is still compared whole. (b) The address list (`examples/testing-library-docs/urls.json`, 207 addresses, written by
   `addresses.mjs` from the original's build) also holds `/opensearch.xml` and `/search`, which the original's build answers
   (Algolia's search page and its OpenSearch description), and two unknown addresses for the 404 page. (c) The page facts also list
   each embedded frame (`<iframe>`: address and title), which the list above had left out: a post embeds a CodeSandbox. Each is a
   stricter or equal comparison, the same for both sides.
2. **23 December 2026, scout run 51389613367 (the original against itself, hosted).** Phone: 19 of 19 states give the same
   pixels in two captures. Desktop: a 61 x 36 px region at x = 888 differs between the two captures of the original on the three
   short pages whose footer is on the first screen (blog-post, recipes-sidebar, not-found): the footer's GitHub star button, a live
   count loaded by `buttons.js`. The workflow's noise floor took it ("noise: desktop-1280/original captures differ"), and the
   original passed itself 38 of 38 with no waiver. The cause is outside the setup's control (a live count on github.com); kept as
   is and named here.
3. **23 December 2026, after the port's first web run (51394487154).** The flow named Starlight's phone menu button as
   `starlight-menu-button button`, from older Starlight versions. Starlight 0.43 draws it as `button.sl-menu-button` (a
   `popovertarget` button, `dist/docs/index.html` of the port's build), so the first run clicked the page's `<h1>` instead on the
   phone and could not capture sidebar-expanded, dark-theme and dark-kept there ("nothing to tap", "nothing to click"; 3 of 38
   not captured). The selector list now names `.sl-menu-button`; nothing else in the flow changed. The first run's numbers are
   kept in `PORT-LOG.md`.
4. **24 December 2026, after content run 51402931578 (200 of 207).** One of its seven findings was `/blog/feed.json`: the
   `content_html` of its three posts was compared as raw HTML. Amendment 1 (a) already said this HTML is reduced to page facts,
   but the normaliser only applied that to bodies it received as text. A JSON body reaches the adapter already parsed (`kind:
   json`), so the JSON Feed skipped the reduction. `page-facts.mjs` now reduces `content_html` in a parsed JSON Feed the same way.
   The comparison is the one amendment 1 describes, and it is the same for both sides. With this change and no change to the port, the next run
   (51408751888) gave 201 of 207. The 200 of 207 is kept in `PORT-LOG.md` and `README.md`.
5. **25 December 2026, after the ledger run from `main` (51423747672), for #1177.** The port changed after its proof: `/blog/archive`
   listed the years newest first, the original oldest first (`PORT-LOG.md` entry 23, rule `blog.05`). No criterion, comparator,
   threshold, address or list above changed, and no waiver was added. The content proof still fails on the six addresses of
   `known.01`, `known.03`, `known.04` and `known.05`; the numbers of the earlier runs are kept as they are.
