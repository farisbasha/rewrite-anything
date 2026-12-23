# Example: Redux to Zustand (React Boilerplate CRA template)

The React Boilerplate CRA template (React 18.2, Redux Toolkit 1.8 slices injected with redux-injectors, one redux-saga saga,
react-redux 7.2 hooks, Create React App 5, MIT), its Redux state ported to Zustand 5.1 and checked with `rwa web compare` in the
same browser. Pack: [packs/redux-to-zustand](../..). The contract of this folder is [docs/web-proofs.md](../../../../docs/web-proofs.md).

Status: computed from the ledger. The ledger run from `main` (51308012131) and the hosted run on the port branch (51277683970)
both pass 26 of 26 results (structure, replica at
0 px, console; noise floor 0 px): [proof/README.md](../../proof/README.md). Planted defects: 5 of 7 judged caught, the 2 misses predicted, 1 not judged
([proof/DEFECTS.md](../../proof/DEFECTS.md)).

## What is compared

The 13 states of [flow.json](flow.json) at a phone and a desktop size: the reasons are the rows of the pre-registration. The
original is built from its pinned commit by [build-original.sh](build-original.sh) with its own `yarn.lock`, one recorded line change
(the API address in the saga) and the local font stylesheet of [offline/](offline/README.md). The data comes from
[mock-api/](mock-api/), offline and stateless; two of its users answer late on purpose (`slow-user` after 2.5 s, `very-slow-user`
after 30 s), so the cancellation of an older request and the loading state leave a trace in the page.

## How the port is made

Only state changes: the port keeps the original's components, styles, `public/`, build configuration (`.eslintrc.js`,
`.prettierrc`, `.babel-plugin-macrosrc.js`, `.env.*`) and its `yarn.lock` with the Redux packages replaced by `zustand` 5.1.1. The
theme slice and the repository form's slice and saga became two stores (`styles/theme/slice/index.ts`,
`app/pages/HomePage/Features/GithubRepoForm/slice/index.ts`); `Provider`, `configureStore`, the injectors and `RootState` are gone.
The images and icons are fetched from the original at its pin by [fetch-assets.sh](fetch-assets.sh) (sha256 in
[port-assets.sha256](port-assets.sha256)).

## Reproduce it

Hosted (what the reports come from): dispatch the workflow "Web proof (hosted)" with the proof id
`redux-to-zustand-react-boilerplate-cra` ([web-proof.json](web-proof.json)), and "Web seeded defects (hosted)" with this folder for
the planted defects.

Locally (node 22, git, Yarn through npx, Chrome and `rwa` built from this repository):

```sh
RWA=dist/src/cli.js CHROME_BIN=/path/to/chrome packs/redux-to-zustand/examples/react-boilerplate-cra/gate.sh out/zustand
RWA=dist/src/cli.js CHROME_BIN=/path/to/chrome packs/redux-to-zustand/examples/react-boilerplate-cra/mutants.sh out/zustand
```
