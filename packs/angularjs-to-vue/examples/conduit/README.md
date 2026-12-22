# Conduit: AngularJS 1.5 to Vue 3 (web proof folder)

The contract of this folder is [docs/web-proofs.md](../../../../docs/web-proofs.md). Pack: [packs/angularjs-to-vue](../..).
Pre-registration: [proof/PREREG.md](../../proof/PREREG.md).

| File | Who runs it | What |
|---|---|---|
| `build-original.sh` | judge job | clones the AngularJS app at its pinned commit and runs its own `gulp build` (node 10 for gulp 3), with the two replaced lines named in the script |
| `package-lock.original.json` | judge job | the lockfile of the original's own `package.json` (the repository has none) |
| `assets/main.css` | judge job | the stylesheet the original links, from the web archive (its host answers 404) |
| `flow.json` | both capture steps | the 26 states of the pre-registration |
| `mock-api/` | both capture steps | the offline Conduit API of `angularjs-to-angular` (fixtures of mutoe/vue3-realworld-example-app, MIT) |
| `web-proof.json` | the workflow | the manifest: both devices, the mock on port 18095, the pinned original, the console check |
| `build-port.sh` | build-port job | `npm ci` and `npm run build` in `port/` (copy `main.css`, `vite build`) |
| `port/` | | the Vue 3.5 port: Vue Router 5, Pinia, Vite; `MAPPING.md` and `PORT-NOTES.md` say where each piece comes from |
| `gate.sh` | you, locally | the whole proof on one machine: build both, capture twice, judge, summarise |
| `mutants.sh` | `web-mutants.yml` | the control and the 27 planted defects of the pre-registration, one per copy of the port |

Result: [proof/README.md](../../proof/README.md). Planted defects: [proof/DEFECTS.md](../../proof/DEFECTS.md).
