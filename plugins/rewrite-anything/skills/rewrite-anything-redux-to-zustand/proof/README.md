# Proof

Pre-registered in [PREREG.md](PREREG.md): the React Boilerplate CRA template (MIT, pinned at 535c8544), its two Redux Toolkit slices,
one redux-saga saga and the redux-injectors setup, 13 states at a phone and a desktop size (26 results), ported to two Zustand 5.1
stores in [examples/react-boilerplate-cra/port](../examples/react-boilerplate-cra/port/). React, styled-components, the router,
i18n, react-scripts and every other locked dependency stay.

The pack's status comes from the proof ledger (`rwa ledger show redux-to-zustand`), written only by the hosted run on `main`.

## Result

| Run | Where | Result |
|---|---|---|
| [51275530993](https://github.com/farisbasha/rewrite-anything/actions/runs/51275530993) | hosted, branch `zustand-pack/scout`: the original in the port's place (A/A) | 26 of 26, noise floor 0 px |
| [51277683970](https://github.com/farisbasha/rewrite-anything/actions/runs/51277683970) | hosted, branch `redux-to-zustand-port`, the port as first written (8f59cfd1, port tree 8bb299ea) | **26 of 26** ([report](results/preview-51277683970.proof-report.v0.json)) |

Run 51277683970 (GitHub-hosted ubuntu, image 20261214.36.1, Google Chrome 159.0.8154.58, node 22.24.0, zustand 5.1.1, React 18.2.0,
react-scripts 5.0.1): every result passes structure, replica at 0 differing pixels and the console check, no waiver; noise floor
of the original against itself 0 px in all 26 pairs. It is the first and only run of the port: nothing was changed after it. A
run on a branch never writes the ledger.

## Ledger run from `main`

[web-proof.yml run 51308012131](https://github.com/farisbasha/rewrite-anything/actions/runs/51308012131), dispatched on `main`
(judge and port at `2b7ab6fa`, port tree `8bb299ea`, the same tree as the preview, 23 December 2026): **pass, 26 of 26** (structure,
replica and console), noise floor 0 px, 0 differing pixels, no waivers; recorded in the proof ledger by prove-publish run
51313651312. The report is [results/ledger-51308012131.proof-report.v0.json](results/ledger-51308012131.proof-report.v0.json).

The states were checked against their rows in the scout run (PREREG "Amendments"), and the port's desktop capture of
`repos-latest-wins` was opened (anna's two repositories). Three limits of what the captures show: the theme radios are compared only
where they are on the captured screen (not in `home` or `theme-after-reload`); on the desktop the form is below the first screen of
`home` and `theme-after-reload`, so their list is compared on the phone only; on the phone the loading indicator of `repos-loading`
is outside the captured area.

Planted defects: [DEFECTS.md](DEFECTS.md), 5 of 7 judged defects caught, the 2 misses predicted in the pre-registration, 1 not
judged (`selector-new-object` crashes the page: the console check fails, the page checks print `error`). One catch
(`mount-load-dropped`) came from two states other than the one predicted, which passed (the first-screen limit above). Port findings and the
rules they became: [PORT-LOG.md](PORT-LOG.md).

## Not covered

- The number and order of requests (the debounce, defect `debounce-dropped`) and the moment the username is read when nothing is
  typed during the wait (defect `username-from-closure`).
- Redux DevTools and Zustand's `devtools` middleware, intermediate renders and re-render counts.
- The language switch, the system theme in a dark browser, hover and focus, animations, other browsers, the real GitHub API.
- The loading indicator at the phone size, the theme radios of `home` and `theme-after-reload`, and the repository list of those two
  states on the desktop: outside the captured screen.
- `connect`, thunks, RTK Query, cross-slice selectors, server rendering and hydration, tests: the original has none of them
  (`mappings/not-exercised.md`, documentation only).
- Defects were planted and judged on the desktop viewport only.
