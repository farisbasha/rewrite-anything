# Job listing: jQuery 3.4 to Vue 3 (web proof folder)

The contract of this folder is [docs/web-proofs.md](../../../../docs/web-proofs.md); `web-proof.json` is its manifest. Pack:
[packs/jquery-to-vue](../..). Pre-registration (written before the port): [PREREG.md](../../proof/PREREG.md). Results, planted defects
and limits: [proof/README.md](../../proof/README.md). The original, its pin, the mock, the placeholders and the flow are the same files
as `packs/jquery-to-react/examples/job-listing/`.

| File | Who runs it | What |
|---|---|---|
| `web-proof.json` | the workflow | id, pack, viewports, flow, port folder, build scripts, mock API, reset, console check |
| `build-original.sh` | judge job | clones the job board at its pinned commit and serves `public/` as it is, with the photo placeholders |
| `build-port.sh` | unprivileged job (no token) | builds `port/`, then puts the same photo placeholders in place |
| `placeholders/` | both builds | neutral pictures that stand in for the carousel photographs, pinned by sha256 (`apply.sh`) |
| `flow.json` | both capture steps | the 18 states; `"clock": "running"` for jQuery's fades |
| `mock-api/` | both capture steps | the json-server stand-in on `http://localhost:3000`, invented fixtures |
| `reset.sh` | both capture steps | puts the mock's data back before every capture run |
| `gate.sh` | you | all of the above in order, then the summary |
| `mutants.sh` | you, or the hosted web-mutants run | plants defects into a copy of the port and checks each is reported |
| `port/` | built, never run on the judge | the Vue port: five pages, Vue 3, Vite, `<script setup>`; the original's CSS fetched from the pinned commit by hash |

## Reproduce it

```bash
npm ci && npm run build
RWA=$PWD/dist/src/cli.js packs/jquery-to-vue/examples/job-listing/gate.sh /tmp/jqvue
RWA=$PWD/dist/src/cli.js packs/jquery-to-vue/examples/job-listing/mutants.sh /tmp/jqvue
```

Needs node 22, npm, git, python3, curl and Chrome (`CHROME_BIN`); port 3000 free for the mock. The hosted proof:
`gh workflow run web-proof.yml -f pair=jquery-to-vue-job-listing`.
