# Example: Ember to React (api-docs)

The Ember API documentation viewer (https://github.com/ember-learn/ember-api-docs, MIT, pinned at
e750dd04e0eea7641010a38b5ec0977447206228: Ember 6.7, Ember Data 4.12 with its own adapter and serializer) and its React 19 port in
[port/](port/), checked with `rwa web compare` in the same browser. Pack: [packs/ember-to-react](../..). The contract of this folder is
[docs/web-proofs.md](../../../../docs/web-proofs.md); the results are in [../../proof/README.md](../../proof/README.md).

## What is compared

The 25 states of [flow.json](flow.json) at a phone and a desktop size: the landing pages, class, package, namespace and function
pages, the member filters, the sidebar's private toggle, the version select, the 404 and not-found pages, the Ember Data and Ember CLI
pages, an old `.html` address and three links. The data is this proof's own ([data/make.mjs](data/make.mjs)), served from the built
folder of both sides, as the original's adapter reads it; no mock API.

## How the port is built

| Ember | Port |
|---|---|
| `app/router.js`, route classes with `model` and `redirect` hooks | `src/router.tsx`: `createBrowserRouter`, one route object per Ember route (the `id` is the Ember name), loaders and `redirect` |
| Ember Data: models, `adapters/application.js`, `serializers/application.js` | `src/data/store.ts`: `findRecord` with the adapter's addresses, a promise cache, the serializer's normalisation |
| services (`filter-data`, `project`, `meta-store`, `legacy-module-mappings`) | `src/services/`: small external stores read with `useSyncExternalStore` |
| controllers' getters and actions | plain functions in the page components |
| templates and helpers | JSX in `src/components/`, helpers in `src/lib/` |
| `ember-styleguide`, `ember-power-select`, `ember-cli-showdown` + `ember-showdown-shiki` | `Chrome.tsx`, `PowerSelect.tsx`, `lib/markdown.ts` (showdown 2.1.0, Shiki 1.10.1, the same sub-parser) |

The stylesheets are the original's built CSS, unchanged (`public/assets/`). Third-party artwork is fetched at build time and checked
against its hash (`scripts/fetch-assets.mjs`); the Inter fonts come from `inter-ui` 3.15.0.

## Reproduce it

```bash
npm ci && npm run build
RWA=$PWD/dist/src/cli.js packs/ember-to-react/examples/api-docs/gate.sh /tmp/api-docs-work
RWA=$PWD/dist/src/cli.js packs/ember-to-react/examples/api-docs/mutants.sh /tmp/api-docs-work   # the planted defects
```

`build-original.sh` needs pnpm (corepack) and the network for the dependencies; `build-port.sh` needs the network for npm and the
fetched artwork.
