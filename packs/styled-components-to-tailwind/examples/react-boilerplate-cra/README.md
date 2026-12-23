# React Boilerplate CRA template: styled-components 5.3 to Tailwind CSS 3.4

The web proof of the `styled-components-to-tailwind` pack. Pre-registration: [../../proof/PREREG.md](../../proof/PREREG.md);
results: [../../proof/README.md](../../proof/README.md).

Status: **pre-registered, no port yet.** No result exists for this folder; the numbers come from the proof report of the port.
The port (`port/`), its build script and `web-proof.json` come in the port's own pull request.

| File | What it is |
|---|---|
| `build-original.sh` | clones react-boilerplate/react-boilerplate-cra-template at `535c8544`, installs from its `yarn.lock` with Yarn 1.22.22 (no install scripts) and builds it with react-scripts 5.0.1 under node 22; the GitHub API address in the repository form's saga points at `WEB_PROOF_API` |
| `offline/` | a local copy of the Inter stylesheet and font; `apply.sh` points the built app at it |
| `mock-api/` | offline stand-in for `GET /users/:username/repos` of the GitHub REST API, one username per answer the saga handles, invented data |
| `flow.json` | the states of PREREG.md, frozen clock |
