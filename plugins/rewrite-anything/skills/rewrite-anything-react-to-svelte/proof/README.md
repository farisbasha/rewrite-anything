# Proof

Pre-registered in [PREREG.md](PREREG.md): the React 19 + Vite RealWorld (Conduit) application of TonyMckes (MIT, the `frontend/`
workspace at 5e127d85), 34 states at a phone and a desktop size (68 results), ported to Svelte 5 (runes) with SvelteKit 3.5
(hash router, `adapter-static`) and Vite in [examples/conduit/port](../examples/conduit/port/).

Status: experimental until the run on `main` writes the ledger.

## Result

| Run | Where | Result |
|---|---|---|
| 50691210215 | hosted, branch, first dispatch | no result: the port did not build on Linux (lockfile with macOS bindings only, PORT-LOG 14) |
| 50691707876 | hosted, branch, the first complete run (forms with `value` and an input handler) | 68 of 68, verdict pass |
| 50701011174 | hosted, branch, the port after PORT-LOG 15 (`bind:value`, as the criteria ask) | **68 of 68** ([report](results/branch-50701011174.proof-report.v0.json)) |

Run 50701011174 (GitHub-hosted ubuntu, Chrome 159 of the image, node 22): every result passes structure, replica at 0 differing
pixels and the console check, no waiver; noise floor of the original against itself 0 px. A run on a branch never writes the
ledger.

Planted defects: [DEFECTS.md](DEFECTS.md), 18 of 20 caught (one predicted miss, one wrong prediction). Port findings and the rules
they became: [PORT-LOG.md](PORT-LOG.md).

## Not covered

- Everything under "Not compared" in [PREREG.md](PREREG.md): hover and focus, scrolling, the dropdown closing on `mouseleave`,
  deleting an article or a comment (#819), the alerts of a signed-out visitor, link targets, the document title, development-only
  behaviour, server rendering, the address bar, other browsers, dark mode.
- The comment delete button shown on someone else's comment (planted defect `trash-on-all-comments`): the states the capture
  judges do not show the comment list, so the proof cannot see it.
- Defects were planted and judged on the desktop viewport only.
