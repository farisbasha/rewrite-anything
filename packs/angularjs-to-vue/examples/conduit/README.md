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

The manifest (`web-proof.json`), the port, its build script and the planted defects come with the port.
