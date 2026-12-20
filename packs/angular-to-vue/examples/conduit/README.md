# Conduit: Angular 21 to Vue 3 (web proof folder)

The contract of this folder is [docs/web-proofs.md](../../../../docs/web-proofs.md). Pack: [packs/angular-to-vue](../..).
Pre-registration: [proof/PREREG.md](../../proof/PREREG.md).

| File | Who runs it | What |
|---|---|---|
| `build-original.sh` | judge job | clones the Angular app at its pinned commit, points its one API line at the mock, builds it with `ng build` |
| `flow.json` | both capture steps | the 26 states of the pre-registration |
| `mock-api/` | both capture steps | the offline Conduit API of `angularjs-to-angular` (fixtures of mutoe/vue3-realworld-example-app, MIT) |

The manifest (`web-proof.json`), the port, its build script and the planted defects come with the port.
