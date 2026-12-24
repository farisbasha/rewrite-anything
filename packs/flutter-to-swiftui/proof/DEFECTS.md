# Planted defects

Ten small bugs, written and committed before any defect run (`examples/streaks/defects.json`, the edits in `defect-patches.json`;
d6 and d7 are on stats, which is not registered on iOS), each built into its own copy of the port and proved on the screen it
touches. Scored by `scripts/android-defects.mjs` at scale 3 (caught = the screen does not pass and a finding points at the defect).
Predictions: `PREREG.md`.

| Id | Defect | Where | Expected finding | Result | Why missed |
|---|---|---|---|---|---|
| d1-summary-percent | ring percentage 20 points too high | today | the summary card's label differs, ink in the ring | caught | |
| d2-habit-name | first habit named Drink tea | today | element "Drink water" missing | caught | |
| d3-tile-gap | habit tiles 6 pt apart instead of 10 | today | every tile below the first moves | caught | |
| d4-week-selection | no day selected in the week strip | today | an amber cell turns pale | caught | |
| d5-fab-icon | FAB without its plus icon | today | the icon is gone, the label moves | caught | |
| d8-best-streak | Best streak tile shows the current streak | habit | none (predicted missed) | missed | on this seed the current and best streak of Drink water are equal, so the screen does not change; predicted in PREREG |
| d9-heatmap-title | heatmap card titled Last 10 weeks | habit | element text differs | missed | predicted caught. The port labels the card with a fixed string (`.label("Last 12 weeks")`), so the defect changed only the glyphs "12" to "10": a 26 pt² cluster, under the 150 px² threshold, and ink 99.38 %. On Android the label follows the title and the same defect was caught. |
| d10-goal-default | Goal starts at 5 days | new | the selected segment moves | missed | predicted caught. On iOS the system keyboard covers the sheet below "Color", so the goal segments are not in the captured viewport and the screen is unchanged (ink 99.05 %, as the faithful run). The prediction did not account for the keyboard. |
| d11-colour-order | first two colours swapped | new | two dots change colour | caught | |
| d12-best-streak-off-by-one | Best streak one day less | habit | the number changes | caught | |

**7 of 10 caught**. Two predictions failed (d9, d10), both for reasons of what this port and screen show, not of the judge's
thresholds; neither defect nor threshold was changed after the run.

Findings per defect (from the run's `defects/defects.md`): d1 the summary element's text ("60%" for "40%"), ink 98.6 %; d2 ink
98.24 % and a 174 px² cluster on the first tile; d3 clusters of 2,836 px² where the tiles moved, ink 84.07 %; d4 a 24,141 px² cluster
on the week strip; d5 ink 96.45 %, a 2,220 px² cluster on the FAB; d8 habit passed at 99.42 %; d9 habit passed at 99.38 %; d10 new
passed at 99.05 %; d11 clusters of 6,472 and 5,946 px² on the first two colours; d12 the "Best streak" element's text and a 94 px²
cluster.

How it ran: hosted run [51556933410](https://github.com/farisbasha/rewrite-anything/actions/runs/51556933410) of `ios-proof.yml`
with `-f defects=true` (otherwise the command in `README.md`), 24 Dec 2026.
