# Planted defects

Twelve small bugs, written and committed before any defect run (`examples/streaks/defects.json`, the edits in
`defect-patches.json`), each built into its own copy of the port and proved on the screen it touches. Scored by
`scripts/android-defects.mjs` (caught = the screen does not pass and a finding points at the defect). Predictions: `PREREG.md`.

| Id | Defect | Where | Expected finding | Result | Why missed |
|---|---|---|---|---|---|
| d1-summary-percent | ring percentage 20 points too high | today | the summary card's label differs, ink in the ring | caught | |
| d2-habit-name | first habit named Drink tea | today | element "Drink water" missing | caught | |
| d3-tile-gap | habit cards 6 dp apart instead of 10 | today | every card below the first moves | caught | |
| d4-week-selection | no day selected in the week strip | today | an amber cell turns pale | caught | |
| d5-fab-icon | FAB without its plus icon | today | the icon is gone, the label moves | caught | |
| d6-bar-colour | 7-day bars in the outline colour | stats | seven bars change colour | caught | |
| d7-streak-order | top streaks listed shortest first | stats | rows swap | caught | |
| d8-best-streak | Best streak tile shows the current streak | habit | none (predicted missed) | missed | on this seed the current and best streak of Drink water are equal, so the screen does not change; predicted in PREREG |
| d9-heatmap-title | heatmap card titled Last 10 weeks | habit | element text differs | caught | |
| d10-goal-default | Goal starts at 5 days | new | the selected segment moves | caught | |
| d11-colour-order | first two colours swapped | new | two dots change colour | caught | |
| d12-best-streak-off-by-one | Best streak one day less | habit | the number changes | caught | |

**11 of 12 caught**, the one miss as predicted. Every prediction held.

Findings per defect (from the run's `defects/defects.md`): d1 the summary element's text ("60%" for "40%") and two small clusters in
the ring, ink 98.79 %; d2 ink 98.49 % and the habit element's text; d3 clusters of 2,044 px² where the cards moved, ink 84.91 %; d4 a
19,938 px² cluster on the week strip; d5 ink 97.41 %, a 1,648 px² cluster on the FAB; d6 a 10,906 px² cluster on the bars; d7 a
1,111 px² cluster on the streak rows; d8 habit passed at 98.97 %; d9 the heatmap title element missing; d10 31 px² cluster on the
goal segments; d11 clusters of 4,987 and 4,616 px² on the first two colours; d12 a 52 px² cluster on the Best streak number.

How it ran: hosted run [51559863370](https://github.com/farisbasha/rewrite-anything/actions/runs/51559863370) of `android-proof.yml`
with `-f defects=true` (otherwise the command in `README.md`), 24 Dec 2026.
