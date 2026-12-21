# Port log: react-to-svelte

Written while porting, not after. Each time the original surprised me, the pack was silent or wrong, or a proof run found a
difference, one entry. Entries that will happen again become rules (card `harness/contrib/pack/3-port.md`).

## What I read

- This repository: the project's lane rules, `harness/contrib/pack.md` and its step cards, `harness/contrib/pack-web.md`,
  `docs/web-proofs.md`, `docs/packs/STYLE.md`, `packs/react-vite-to-nextjs` (the same original, its `examples/conduit`),
  `packs/ember-to-react` (layout of a recent web pack), the web capture driver (`src/modes/app/drivers/web/flow.ts`, `capture.ts`).
- The original at 5e127d85: every file of `frontend/src` (routes, components, contexts, the hook, services, helpers),
  `frontend/index.html`, `frontend/vite.config.js`, `frontend/package.json`, `package-lock.json` (versions), and of `backend/` the
  controllers, `helper/customErrors.js`, `helper/helpers.js`, `middleware/errorHandler.js` and the route files (for the mock API).
- Upstream: the Svelte 5 pages on `$effect`, context and `{#each}`, the SvelteKit pages on configuration (`router.type`) and
  shallow routing (`goto` state), the `@sveltejs/kit` 3.5.3 type definitions (`router.type?: 'pathname' | 'hash'`), the exports of
  `markdown-to-jsx` 9.7.9 (`./html` entry).

## Log

<!-- One line each: what happened, the evidence (a file, a finding, a run), what you did. -->

- 1. Before the port: the original asks for `offset=<page index>` and its own backend multiplies by `limit`
  (`backend/controllers/articles.js`: `offset: offset * limit`). The mock follows the backend; the port must send the page index as
  the original does. Planted defect `offset-times-limit` checks it.
- 2. Before the port: `markdown-to-jsx` 9.7.9 ships an HTML entry (`markdown-to-jsx/html`, `compiler`). On the 13 texts of this
  proof's data it gave the same markup as the React entry except `start="1"` on an `<ol>` and `class=""` on a block `<code>`
  (local check with `react-dom/server`). Rule: `lib.01`.
- 3. Before the port: SvelteKit 3.5.3 keeps `router.type: 'hash'` (type definitions), so the port can keep the `/#/...` addresses
  of `HashRouter`. Rule: `routing.01`.
- 4. Before the port: after a sign-in through the form, the capture's answer to `window.confirm` comes back as Cancel although the
  dialog is recorded (local check: true on a direct load, false after the sign-in tap). Delete Article and delete comment cannot be
  reached on either side; left out of the flow, issue #819. Rule: none (a driver question, not a port rule).
- 5. Before the port: a preview's text is not tappable by its title (the whole link is one control whose name is title,
  description, "Read more..." and tags). The flow clicks the link by its address instead. Rule: `pre-port.06`.
- 6. Before the port: the mock keeps what the flow writes, so the states read each other's writes in flow order (in the full local
  run the comment state shows "Unfollow chen ( 1 )" from the follow state before it). `reset.sh` restores the seed before each
  capture run. Rule: `pre-port.05`.
- 7. Port: SvelteKit 3.5.3 stops the build on `svelte.config.js` (`config_file_unsupported`: "Please pass configuration via the
  `sveltekit(...)` plugin"). The options go to the plugin in `vite.config.js`, without the `kit` key (`router`, `adapter`; the
  `Config` type and `src/core/config/options.js` of the package). Rule `routing.01` corrected.
- 8. Port: the next build error, `module_removed_lib`: SvelteKit 3 has no `$lib`. The port declares `"imports": { "#lib/*":
  "./src/lib/*" }` in `package.json` and imports `#lib/...`. Rule: `routing.09`.
- 9. Port: `data-sveltekit-noscroll` is gone in SvelteKit 3 (`src/runtime/client/utils.js` reads `data-sveltekit-reset`, and
  `client-warnings.js` warns for the old name); `goto` takes `reset: false` and `replace` (`replaceState` is deprecated, the
  `GotoOptions` type). The original has no `<ScrollRestoration>`, so neither side resets scroll or focus. Rule: `routing.10`.
- 10. Port: `page.state` is `{}` after a navigation without state, where `useLocation().state` is `null`; `if (state) return` would
  then skip every fetch. A helper treats an empty object as no state (`routeState` in `src/lib/link.js`). Rule `routing.07`
  extended.
- 11. Port: React Router's `NavLink` writes `aria-current="page"` on the active link as well as the class; `routing.08` named only
  the class. Rule `routing.08` extended.
- 12. Port: `<Link to="#">` (the Logout item) resolves against the current location in React Router, so its `href` is the current
  hash address and a click stays on the page; the port gives the item the current path. No rule (one item of this application).
- 13. First complete comparison (local, macOS Chrome, desktop viewport only, the port and the original captured the same way with
  `rwa web capture`, `rwa web compare` against the original): structure 30 of 34 states pass, the strict pixel check (budget 0 px)
  20 of 34. Failing: article-from-list, article-signed-in, comment-posted (follow and favourite buttons 2.6 dp narrower) and
  user-menu (the open menu 3.2 dp wider); pixel differences of 4 to 543 px on 14 states. Three causes, each found in the trees and
  fixed from the original's JSX, not from the captures:
  (a) Svelte trims the space at the start of an element's text: `<span class="counter"> ( {n} )</span>` rendered "( 3 )", the
  original " ( 3 )". Rule `tpl.05` extended.
  (b) The three dropdown items were on separate template lines: a space between the inline links, which JSX does not write.
  Rule `tpl.05`.
  (c) JSX keeps `{" "}`, `{text}` and literal text as separate DOM text nodes; Svelte joined them into one, and Chrome shapes
  each node on its own: the 4 px on every signed-out state were the "Home" link (`<i /> {text}`), the rest the buttons. A
  `Text.svelte` that renders one value gives the same nodes. Rule: `tpl.10`.
  After the fixes, the same local comparison: 34 of 34 states, 0 px on the desktop viewport, and then on the phone viewport
  (galaxy-a22-5g, first comparison on it) 34 of 34, 0 px.
- 14. First hosted branch run (web-proof, run 50691210215): the port did not build on Linux, "Cannot find native binding"
  (`@rolldown/binding-linux-x64-gnu`). The lockfile had been written on macOS next to an installed `node_modules` and listed only
  `@rolldown/binding-darwin-arm64`. Written again in an empty folder (`npm install --package-lock-only`): 16 bindings, the same
  versions of every direct dependency. Rule: `done-when.06`.
- 15. Review against the pass criteria after the first hosted runs: the forms used `value={...}` with an `oninput` handler (allowed
  by `tpl.06`), the criterion asks for `bind:value`. `FormFieldset` now takes a `$bindable` value; the sign-in, sign-up, settings,
  editor and comment fields are bound (settings keeps a handler that brings the button back, the tag field keeps the handler that
  splits its text). Local desktop comparison after the change: 34 of 34, 0 px. Rule `tpl.06` unchanged (it already names both).

## Turned into rules

- `lib.01`: from entry 2
- `routing.01`: from entry 3
- `pre-port.05`: from entry 6
- `pre-port.06`: from entry 5
- `routing.01` (corrected): from entry 7
- `routing.09`: from entry 8
- `routing.10`: from entry 9
- `routing.07` (extended): from entry 10
- `routing.08` (extended): from entry 11
- `tpl.05` (extended): from entry 13 (a, b)
- `tpl.10`: from entry 13 (c)
- `done-when.06`: from entry 14

## Not turned into rules

- Entry 1: the page-index offset is this application's contract with its backend; the general rule (keep the request a service
  sends) is `per-unit.02`.
- Entry 4: a question for the capture driver (#819), not for a port.
- Entry 12: one link of this application.
- Entry 15: a check of the port against its own criteria; `tpl.06` already covers both forms.
