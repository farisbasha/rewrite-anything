# Example: React to Svelte (conduit)

The React 19 + Vite RealWorld application of TonyMckes (https://github.com/TonyMckes/conduit-realworld-example-app, MIT, the
`frontend/` workspace pinned at `5e127d8569b300e0a21dc2c20ea680da4967b1aa`) and its Svelte 5 + SvelteKit port, checked with
`rwa web compare` in the same browser. Pack: [packs/react-to-svelte](../..). The contract of this folder is
[docs/web-proofs.md](../../../../docs/web-proofs.md).

Status: ported ([port/](port/)): Svelte 5.63 with runes, SvelteKit 3.5 (hash router, `adapter-static`), Vite 8. The hosted run of
the port branch (web-proof, run 50701011174) passed 68 of 68 results, 0 px on both viewports, console check included. The
pack stays experimental until the run on `main` is in the ledger. Pre-registration: [PREREG.md](../../proof/PREREG.md).

## What is compared

The 34 states of [flow.json](flow.json) at a phone and a desktop size: the feeds (global, tag, page 2, signed in), the article
page (signed out, signed in, the author's own, from a preview's route state, a missing one), profiles and their two child routes,
the sign-in and sign-up forms with their errors, the not-found page, the two guards, the user menu and logout, settings, the
editor (empty, edit, error, publish), favourite, follow and a posted comment. Both sides read the offline mock API of
[mock-api/](mock-api/) (port 18095), which [reset.sh](reset.sh) puts back to its seed before every capture run. The states run in
the order of the flow file, and the mock keeps what earlier states wrote: the order is part of the proof.

## Reproduce it

```bash
npm ci && npm run build
RWA=$PWD/dist/src/cli.js packs/react-to-svelte/examples/conduit/gate.sh /tmp/conduit-work
```

`build-original.sh` needs node 22 and the network for the original's dependencies. [mutants.sh](mutants.sh) plants the defects
of the pre-registration one at a time (after `gate.sh`, same work folder).
