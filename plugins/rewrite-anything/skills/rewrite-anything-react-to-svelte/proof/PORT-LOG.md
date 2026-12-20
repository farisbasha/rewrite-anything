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

## Turned into rules

- `lib.01`: from entry 2
- `routing.01`: from entry 3
- `pre-port.05`: from entry 6
- `pre-port.06`: from entry 5

## Not turned into rules

- Entry 1: the page-index offset is this application's contract with its backend; the general rule (keep the request a service
  sends) is `per-unit.02`.
- Entry 4: a question for the capture driver (#819), not for a port.
