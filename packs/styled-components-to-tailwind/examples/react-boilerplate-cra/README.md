# React Boilerplate CRA template: styled-components 5.3 to Tailwind CSS 3.4

The web proof of the `styled-components-to-tailwind` pack. Pre-registration: [../../proof/PREREG.md](../../proof/PREREG.md);
results: [../../proof/README.md](../../proof/README.md).

Status: **ported.** Hosted preview 51235853961: 24 of 24 (see [../../proof/README.md](../../proof/README.md)); the ledger run
from `main` decides the pack's status.

| File | What it is |
|---|---|
| `build-original.sh` | clones react-boilerplate/react-boilerplate-cra-template at `535c8544`, installs from its `yarn.lock` with Yarn 1.22.22 (no install scripts) and builds it with react-scripts 5.0.1 under node 22; the GitHub API address in the repository form's saga points at `WEB_PROOF_API` |
| `port/` | the Tailwind CSS 3.4 port: the original's components, store, router and i18n, every style moved to classes and `src/styles/index.css`, its own `yarn.lock` |
| `build-port.sh` | the same install and build for `port/`, the same one-line API change; `fetch-assets.sh` fetches the original's images and icons at the pin and checks them against `port-assets.sha256` |
| `web-proof.json` | the proof's definition (devices, mock API, console check, stack versions) |
| `gate.sh` | the whole proof on one machine |
| `mutants.sh` | the planted defects of PREREG.md, one at a time, and a control copy (hosted workflow "Web seeded defects") |
| `offline/` | a local copy of the Inter stylesheet and font; `apply.sh` points both built apps at it |
| `mock-api/` | offline stand-in for `GET /users/:username/repos` of the GitHub REST API, one username per answer the saga handles, invented data |
| `flow.json` | the states of PREREG.md, frozen clock |

## Reproduce

```bash
npm ci && npm run build
RWA=$PWD/dist/src/cli.js packs/styled-components-to-tailwind/examples/react-boilerplate-cra/gate.sh /tmp/sc-tailwind-work
```

Needs node 22, git, curl, Chrome (`CHROME_BIN`). `node scripts/web-proof/check.mjs packs/styled-components-to-tailwind/examples/react-boilerplate-cra`
validates the folder.
