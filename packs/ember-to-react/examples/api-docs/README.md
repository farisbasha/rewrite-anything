# Example: Ember to React (api-docs)

The Ember API documentation viewer (https://github.com/ember-learn/ember-api-docs, MIT, pinned at
e750dd04e0eea7641010a38b5ec0977447206228) and its React port, checked with `rwa web compare` in the same browser. Pack:
[packs/ember-to-react](../..). The contract of this folder is [docs/web-proofs.md](../../../../docs/web-proofs.md).

Status: pre-registered ([PREREG.md](../../proof/PREREG.md)), port not written yet.

## What is compared

The 25 states of [flow.json](flow.json) at a phone and a desktop size: the landing pages, class, package, namespace and function
pages, the member filters, the sidebar's private toggle, the version select, the 404 and not-found pages, the Ember Data and Ember CLI
pages, an old `.html` address and three links. The data is this proof's own ([data/make.mjs](data/make.mjs)), served from the
built folder of both sides, as the original's adapter reads it; no mock API.

## Reproduce it

```bash
npm ci && npm run build
RWA=$PWD/dist/src/cli.js packs/ember-to-react/examples/api-docs/gate.sh /tmp/api-docs-work
```

`build-original.sh` needs pnpm (corepack) and the network for the dependencies.
