# Proof

One application, the Remix Indie Stack (MIT, pinned at 82002859), pre-registered in [PREREG.md](PREREG.md) before the port was
written: 23 states at a phone and a desktop size (46 results), four of them also with JavaScript off. The port is
[examples/indie-stack/port](../examples/indie-stack/port/): React Router 7.18.8 framework mode, its Vite plugin, `flatRoutes()`,
`react-router-serve`. React 18.3.1, Prisma 5.22, Tailwind 3.4, Vite 5.4 and every other dependency stay at the original's lockfile.

Status: computed from the ledger (`rwa pack check --ledger`), never typed here.

Ledger run from `main`: [web-proof.yml run 51316550596](https://github.com/farisbasha/rewrite-anything/actions/runs/51316550596)
(the port as merged in #1020, `main` at 1a45bced, 23 December 2026): **pass, 46 of 46**, 0 differing pixels, noise floor 0 px, no
waiver, attested; the report is [results/ledger-51316550596.proof-report.v0.json](results/ledger-51316550596.proof-report.v0.json),
copied byte for byte from the `proofs` branch.

## Result

| Run | Where | Result |
|---|---|---|
| 51293933615 | hosted, branch `remix-pack-port` at 01fe867f (the first complete run of the port; the later commits on the branch change no file under `examples/`) | 46 of 46, verdict pass ([report, as committed in #1020](https://github.com/farisbasha/rewrite-anything/blob/1a45bcedc858d53dec85f935813cddbe1884407e/packs/remix-to-react-router7/proof/results/branch-51293933615.proof-report.v0.json); removed when the ledger report replaced it) |
| 51316550596 | hosted, `main` at 1a45bced (#1020), ledger | **46 of 46**, pass ([report](results/ledger-51316550596.proof-report.v0.json)) |

Run 51293933615 (GitHub-hosted ubuntu, Google Chrome 159.0.8154.58, node 22.24.0): every result passes structure, replica at 0
differing pixels and the console check, and `home`, `login`, `notes` and `note` also pass without JavaScript; no waiver, no ignore
rule. The noise floor of the original against its own second capture is 0 px in all 23 pairs at both viewports. Each capture of
the port was checked against its row (the address and texts of every state, and the screenshots of `note-created` and
`login-password-short`): no state shows the log-in page, an error or an empty page where its row expects something else.

Planted defects: [DEFECTS.md](DEFECTS.md).

## Not covered

- Everything under "Not compared" in [PREREG.md](PREREG.md): HTTP status codes and headers, the document head, focus after an
  error, intermediate renders and request counts, development-only behaviour, deployment files, the real pictures of the index page.
- The parts of the upgrade the original does not use (`mappings/not-exercised.md` and the *docs only* rows): `defer`, fetchers,
  splat routes, custom servers, Cloudflare, `headers` exports.
- `rwa routes` lists no route of the port: it reads React Router 7 `routes.ts` files written with `route()`, `index()`, `layout()`
  and `prefix()`, not `flatRoutes()` (PORT-LOG 14).
