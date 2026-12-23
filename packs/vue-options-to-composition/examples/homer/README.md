# Homer: Vue 3.5 Options API to `<script setup>` (web proof folder)

The contract of this folder is [docs/web-proofs.md](../../../../docs/web-proofs.md); `web-proof.json` is its manifest. Pack:
[packs/vue-options-to-composition](../..). Pre-registration (written before the port): [PREREG.md](../../proof/PREREG.md). Results,
planted defects and limits: [proof/README.md](../../proof/README.md).

| File | Who runs it | What |
|---|---|---|
| `web-proof.json` | the workflow | id, pack, viewports, flow, port folder, build scripts, console check |
| `build-original.sh` | judge job | builds Homer at its pinned commit with its own lockfile, then puts its offline demo data in place |
| `build-port.sh` | unprivileged job (no token) | checks out the same pin, replaces every component and both mixins with `port/`, builds the same way |
| `flow.json` | both capture steps | the 16 states (3 of them `home` scrolled), frozen clock |
| `gate.sh` | you | all of the above in order, then the summary |
| `mutants.sh` | you, or the hosted web-mutants run | plants defects into a copy of the port and checks each is reported |
| `port/` | built, never run on the judge | the port's own files only: `src/App.vue`, every `src/components/**/*.vue`, `src/composables/` |

The port changes script blocks only (templates and styles are the original's, byte for byte), so it stores only the files it
rewrote; package.json, the lockfile, the Vite config, the styles, the utils and the demo data come from the original's pinned
commit at build time. [port/MAPPING.md](port/MAPPING.md) lists the rules each file used.

## Reproduce it

```bash
npm ci && npm run build
RWA=$PWD/dist/src/cli.js packs/vue-options-to-composition/examples/homer/gate.sh /tmp/homer-proof
RWA=$PWD/dist/src/cli.js packs/vue-options-to-composition/examples/homer/mutants.sh /tmp/homer-proof
```

Needs node 22 with corepack (pnpm comes from Homer's `packageManager` field), git, python3 and Chrome (`CHROME_BIN`). The hosted
proof: `gh workflow run web-proof.yml -f pair=vue-options-to-composition-homer`.
