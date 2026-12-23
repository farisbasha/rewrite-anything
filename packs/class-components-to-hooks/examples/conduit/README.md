# Example: React class components to hooks (Conduit)

The RealWorld Conduit app of GoThinkster (React 16.14, Redux, react-redux 5 `connect`, react-router 4, react-scripts 1.1.1, MIT),
its 13 class components ported to function components with hooks, checked with `rwa web compare` in the same browser. Pack:
[packs/class-components-to-hooks](../..). The contract of this folder is [docs/web-proofs.md](../../../../docs/web-proofs.md).

Status: computed from the ledger. The ledger run from `main` (51208114412) passes 42 of 42 results (structure, replica at 0 px, console;
noise floor 0 px): [proof/README.md](../../proof/README.md). Two of the 42 (`editor-invalid`, both viewports) compare the
original's own crash on the editor's error response, not the error list its row names. Four states added later (PREREG
amendments 2 and 3) pass on the branch, 50 of 50. Planted defects: 7 of 8 caught ([proof/DEFECTS.md](../../proof/DEFECTS.md)).

## What is compared

The 25 states of [flow.json](flow.json) at a phone and a desktop size: the reasons are the rows of the pre-registration. The
original is built from its pinned commit by [build-original.sh](build-original.sh) with the committed lockfile, two recorded line
changes (the API root, the stylesheet link) and the archived stylesheet in [assets/](assets/). The data comes from
[mock-api/](mock-api/), offline and stateless.

## How the port is made

Only the components change: the port keeps `package.json`, the lockfile, the store, the reducers, `agent.js` (its API root read
from `REACT_APP_API_ROOT`) and `public/` of the original, and rewrites each class as a function component with hooks.

## Reproduce it

Hosted (what the reports come from): dispatch the workflow "Web proof (hosted)" with the proof id
`class-components-to-hooks-conduit` ([web-proof.json](web-proof.json)), and "Web seeded defects (hosted)" for the planted defects.

Locally (node 22, git, npm, Chrome and `rwa` built from this repository):

```sh
RWA=dist/src/cli.js CHROME_BIN=/path/to/chrome packs/class-components-to-hooks/examples/conduit/gate.sh out/hooks
RWA=dist/src/cli.js CHROME_BIN=/path/to/chrome packs/class-components-to-hooks/examples/conduit/mutants.sh out/hooks
```

[build-original.sh](build-original.sh) builds the original from its pinned commit, [build-port.sh](build-port.sh) builds
[port/](port/) with the same lockfile, [gate.sh](gate.sh) captures both twice and judges them, [mutants.sh](mutants.sh) plants the
defects one at a time (result in `<workdir>/mutants/results.tsv`).
