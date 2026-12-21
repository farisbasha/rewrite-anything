# Port log: ember-to-react

Written while porting, not after. Each time the original surprised me, the pack was silent or wrong, or a proof run found a
difference, one entry. Entries that will happen again become rules (card `harness/contrib/pack/3-port.md`).

## What I read

- This repository: `LANE-RULES` of the project, `harness/contrib/pack.md` and its step cards, `harness/contrib/pack-web.md`,
  `docs/web-proofs.md`, `docs/packs/STYLE.md`, `packs/backbone-to-react`, `packs/angularjs-to-react`, `packs/jquery-to-react`.
- The original at e750dd04: `app/router.js`, every file of `app/routes`, `app/controllers`, `app/templates`, `app/components`,
  `app/helpers`, `app/services`, `app/models`, `app/adapters`, `app/serializers`, `app/utils`, `config/environment.js`,
  `ember-cli-build.js`, `prember-urls.js`, `lib/api-docs-data`, `package.json`, `pnpm-lock.yaml` (versions).
- Addons at the locked versions (npm tarballs): `ember-styleguide` 11.3.1 (header, navbar link, sidebar, footer, icon, constants,
  styles), `ember-power-select` 8.12.1, `ember-basic-dropdown` 8.11.0, `ember-cli-showdown` 9.0.1 (`markdown-to-html`),
  `ember-showdown-shiki` 1.2.1 (initializer, grammar, CSS), `prember` 2.1.0 (`lib/config.js`), `inter-ui` 3.15.0 (fonts).
- The data format: `rev-index/ember.json`, `rev-index/ember-6.7.0.json` and one class document of ember-learn/ember-api-docs-data,
  read to learn the format only (no file copied).

## Log

<!-- One line each: what happened, the evidence (a file, a finding, a run), what you did. -->

- 1. Before the port: the first hosted build of the original (run 50426163750) logged "Documentation item not found" while
  building: prember prerenders every address with FastBoot, and FastBoot's adapter fetches from `config.APP.domain`, the live
  https://api.emberjs.com. Turned prerendering off with one changed line (`urls: []`), written in PREREG; no network in the build since.
  Rule: `pre-port.04`.
- 2. Before the port: on the phone the sidebar is behind a floating button (run 50426163750: six states "nothing to click"). The flow
  opens it with one selector that hits the button on the phone and a plain heading on the desktop. Rule: `pre-port.06`.
- 3. Before the port: the version select (`ember-power-select`) did not open on the capture's click (it listens to `mousedown`);
  Enter on its trigger, typed search text and Enter work as for a keyboard user (local capture of run 50428648387's build). Rule:
  `pre-port.06`, `addon.03`.

- 4. First complete local run (macOS, Chrome 159, desktop, 20 December 2026): 16 of 25 replica, 10 of 25 structure. Every state that
  follows a link failed with React Router's error page "destroy_ is not a function": `useEffect(() => window.scrollTo(0, 0))` returned
  the promise current Chrome's `scrollTo` returns, and React called it as the cleanup. Block body. Rule: `routing.11`.
- 5. Same run, structure on the class page: the filter labels "Inherited", "Protected"... measured 5 dp narrower than the original's.
  The original's label text is one node, " Inherited " after the checkbox; the port wrote `{' '}{label}{' '}`, three nodes, and the
  first space was measured with the checkbox. Static runs written as one string everywhere (class page, landing pages, footer, error
  page, sidebar). Rule: `tpl.11`.
- 6. Same run, footer: the sponsor icons were 300 x 150 boxes. `EsIcon` splices `class="footer-contributor-logo"` in front of `xmlns`
  with no space, which an HTML parser accepts and an XML parser rejects; the port parsed the string as SVG XML. Parsed as HTML.
  Rule: `addon.06`.
- 7. Second run: class-toggle-inherited showed the inherited members again. Unchecking Inherited makes the getter return the default,
  the address loses `show`, the loader ran again and applied the default `inherited` to the service. A change made by the checkbox is
  no longer written back. Rule: `state.07`.
- 8. Second run: version-select-open showed the bottom of the page. The search field was focused before the dropdown was positioned,
  while it still sat at the end of `<body>`. Focus after positioning. Rule: `addon.07`.
- 9. Third run (macOS, Chrome 159, both viewports, 20 December 2026): 50 of 50 results pass structure and replica at 0 px, the console
  check passes; the hosted runs decide.
- 10. Packs carry no third-party logos: the Ember logo, the sponsor and social icons, the Tomster picture and the favicon were first
  copied into `public/`; they are now fetched at build time from the ember-styleguide 11.3.1 npm tarball and from the original's pinned
  commit, each checked against its hash (`scripts/fetch-assets.mjs`).
- 11. `npm audit` on the port: showdown 2.1.0 has GHSA-22g5-r2x5-97cx (stored XSS through table header ids), no fixed release. The
  original uses the same version with the same default options (tables are off, so the header-id path is not reached). Kept for the
  proof; handled in a separate change.
- 12. Entry 11 handled: the port passes the converter's HTML through DOMPurify 3.5 before inserting it (`MarkdownToHtml`); showdown
  stays at 2.1.0. Judged by a hosted run of the proof with the sanitiser (see the proof README). Rule: `tpl.12`.

## Turned into rules

- pre-port.04: from entry 1
- pre-port.06: from entries 2 and 3
- addon.03: from entry 3
- routing.11: from entry 4
- tpl.11: from entry 5
- addon.06: from entry 6
- state.07: from entry 7
- addon.07: from entry 8
- tpl.12: from entries 11 and 12

## Not turned into rules

- Entry 10 (logos fetched at build time) is a rule of this repository for every pack, not of the pair.
