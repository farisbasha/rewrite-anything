# Proof

The proof of this pack is the hosted web proof of [examples/edumaster](../examples/edumaster/), pre-registered in
[PREREG.md](PREREG.md) before the port was written: 29 states at two viewports (a 384 px phone and a 1280 px desktop), 58 results,
each judged by structure, pixels against the original's own noise floor, and the console.

| Run | Where | Result |
|---|---|---|
| 50670713572 | hosted, the original against itself (before the port) | 58 of 58, 0 px |
| 50678571856 | hosted, branch, the port as first written (`failOn: none`) | 56 of 58: `blog-newsletter` on both viewports (PORT-LOG 11) |
| 50684441189 | hosted, branch, the port after the fix (`failOn: any`) | **58 of 58** ([report](results/hosted-50684441189.proof-report.v0.json)) |

Branch runs never write the ledger. Status: experimental until the run on `main` writes the ledger. See
[the style guide](https://github.com/farisbasha/rewrite-anything/blob/main/docs/packs/STYLE.md) for what each status needs.

Planted defects: [DEFECTS.md](DEFECTS.md). Port findings and the rules they became: [PORT-LOG.md](PORT-LOG.md).

## Not covered

- Everything listed under "Not compared" in [PREREG.md](PREREG.md): `pricing.html` and the 13 other states dropped for the hosted
  judge's time limit, hover and focus styles, smooth scrolling, `prefers-color-scheme`, the back button and history, the two
  forms' success messages (gone before the capture), the document title and meta description, other browsers.
- The address after a native GET form with no named fields (`blog.html?` in the original, `blog.html` in the port; PORT-LOG 9).
- One sample site. Sites that load jQuery or another library are not this pack's (the html detector hands them to their own
  detector); sites with a build step, server templates or several sites in one repository are untested.
