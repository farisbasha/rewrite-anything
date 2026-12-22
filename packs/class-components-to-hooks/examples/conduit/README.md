# Example: React class components to hooks (Conduit)

The RealWorld Conduit app of GoThinkster (React 16.14, Redux, react-redux 5 `connect`, react-router 4, react-scripts 1.1.1, MIT),
its 13 class components ported to function components with hooks, checked with `rwa web compare` in the same browser. Pack:
[packs/class-components-to-hooks](../..). The contract of this folder is [docs/web-proofs.md](../../../../docs/web-proofs.md).

Status: pre-registered ([../../proof/PREREG.md](../../proof/PREREG.md)); the port comes in its own pull request.

## What is compared

The 21 states of [flow.json](flow.json) at a phone and a desktop size: the reasons are the rows of the pre-registration. The
original is built from its pinned commit by [build-original.sh](build-original.sh) with the committed lockfile, two recorded line
changes (the API root, the stylesheet link) and the archived stylesheet in [assets/](assets/). The data comes from
[mock-api/](mock-api/), offline and stateless.

## How the port is made

Only the components change: the port keeps `package.json`, the lockfile, the store, the reducers, `agent.js` (its API root read
from `REACT_APP_API_ROOT`) and `public/` of the original, and rewrites each class as a function component with hooks.

## Reproduce it

```bash
npm ci && npm run build
RWA=$PWD/dist/src/cli.js packs/class-components-to-hooks/examples/conduit/gate.sh /tmp/conduit-work
```

`node scripts/web-proof/check.mjs packs/class-components-to-hooks/examples/conduit` validates the folder once the port exists.
