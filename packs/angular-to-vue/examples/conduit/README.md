# Conduit: Angular 21 to Vue 3 (web proof folder)

The contract of this folder is [docs/web-proofs.md](../../../../docs/web-proofs.md). Pack: [packs/angular-to-vue](../..).
Pre-registration: [proof/PREREG.md](../../proof/PREREG.md).

| File | Who runs it | What |
|---|---|---|
| `build-original.sh` | judge job | clones the Angular app at its pinned commit, points its one API line at the mock, builds it with `ng build` |
| `flow.json` | both capture steps | the 26 states of the pre-registration |
| `mock-api/` | both capture steps | the offline Conduit API of `angularjs-to-angular` (fixtures of mutoe/vue3-realworld-example-app, MIT) |
| `web-proof.json` | the workflow | the manifest: both devices, the mock on port 18095, the pinned original, the console check |
| `build-port.sh` | build-port job | `npm ci` and `npm run build` in `port/` (fetch the logo, `vue-tsc`, `vite build`) |
| `port/` | | the Vue 3.5 port: Vue Router 5, Pinia, Vite |
| `gate.sh` | you, locally | the whole proof on one machine: build both, capture twice, judge, summarise |
| `mutants.sh` | `web-mutants.yml` | the control and the 22 planted defects of the pre-registration, one per copy of the port |

Result: [proof/README.md](../../proof/README.md). Planted defects: [proof/DEFECTS.md](../../proof/DEFECTS.md).
