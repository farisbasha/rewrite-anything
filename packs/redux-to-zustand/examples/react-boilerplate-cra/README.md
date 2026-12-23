# Example: Redux to Zustand (React Boilerplate CRA template)

The React Boilerplate CRA template (React 18.2, Redux Toolkit 1.8 slices injected with redux-injectors, one redux-saga saga,
react-redux 7.2 hooks, Create React App 5, MIT), its Redux state to be ported to Zustand 5 and checked with `rwa web compare` in the
same browser. Pack: [packs/redux-to-zustand](../..). The contract of this folder is [docs/web-proofs.md](../../../../docs/web-proofs.md).

Status: pre-registered ([proof/PREREG.md](../../proof/PREREG.md)); no port yet.

## What is compared

The 13 states of [flow.json](flow.json) at a phone and a desktop size: the reasons are the rows of the pre-registration. The
original is built from its pinned commit by [build-original.sh](build-original.sh) with its own `yarn.lock`, one recorded line change
(the API address in the saga) and the local font stylesheet of [offline/](offline/README.md). The data comes from
[mock-api/](mock-api/), offline and stateless; two of its users answer late on purpose (`slow-user` after 2.5 s, `very-slow-user`
after 30 s), so the cancellation of an older request and the loading state leave a trace in the page.
