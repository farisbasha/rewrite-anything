# Thirteenth web-to-Expo sample (Finora): the registered run

## The verdict: run 50702843977, NO-GO, 0 of 12

[Run 50702843977](https://github.com/farisbasha/rewrite-anything/actions/runs/50702843977), dispatched once on `main` after the port's merge (#832,
`b8a8fbc8`); the run's commit is `117a02b2` because #831 (another lane, outside the port and proof folders) merged between the merge and the
dispatch. Judge `23499e1c` as registered, flow sha256 `f00e07d4…` as registered. `judge.json`: judge commit, walker equal to the judge's snippet,
workflow same as the judge's, everything outside the port and proof folders equal to the judge: all true. All 24 web trees list Inter Variable; both
native captures hold all 12 states. It counts. Full output: [`structural.txt`](structural.txt).

| State | Matched | Worst position | Findings (the lane's reading, after the run) |
|---|---|---|---|
| dashboard, menu, settings, budgets, budgets-create, budgets-delete, analytics | 27/27 to 65/65 | 1.9 to 5.9 dp | **A** only (menu also **B**) |
| add | 62/62 | 2.9 dp | **A**, **B** |
| add-invalid | 67/67 | 3.1 dp | **A**, **B**, and one reading-order finding ("Add a short description.", index 21 against 22), not examined |
| transactions, transactions-no-match | 47/49, 34/36 | 2.6, 3.3 dp | **A**, **C** |
| recurring | 53/53 | 5.9 dp, text size 20 % | **A**, and the third card's "Generate next occurrence" text as an extra free text (the other four are matched inside their buttons); at the screen's lower part, not resolved |

No position, colour, size or missing-element finding outside these. The lane's reading of the three kinds, each checked against the run's own trees:

- **A, the reference side: a text that is `aria-hidden` is asked for as a screen-reader label** (all 12 states). recharts measures label widths in a
  span it adds to `<body>`, `recharts_measurement_span`, placed at `top: -20000px` with `aria-hidden="true"` (in the built original's chart chunk). It
  stays after the chart's route is left, so every state has it ("₹0", on analytics "₹15K"). The capture marks it `hidden` (aria-hidden) and
  `visuallyHidden` (off screen); `hiddenLabels` (structural/compare.ts) keeps every visually hidden text and does not skip `hidden` ones, so the port is
  asked for an accessibility label that no screen reader reads. **The twelfth sample's insights row ("₹0k ... for screen readers only") is the same
  span** (`hidden: true` in run 50665267806's web tree): the reading there is corrected here.
- **B, the port side: a text of a control under an overlay is given to the control above it** (add, add-invalid, menu). `ownTexts` gives a text in a
  control to the smallest control whose box holds the text's centre, by geometry only. In the port the page's "Add Transaction" button lies under the
  dialog; its text's centre (204, 243) is inside both that button and the dialog's smaller "Income" button, so it is read as "Add Transaction Income"
  on "Income". In the menu, "Budgets" (drawer) lands on the month button under it and "Add Transaction" on "Analytics". The web side is not affected:
  a web control's own text is carried in the control's runs, not as a separate item.
- **C, the capture: an empty field's accessible name is taken as its typed value** (transactions, transactions-no-match). The port's From and To date
  fields are empty and labelled (the raw dump: name "From", text ""). `fieldTexts` (snippets/capture-android.mjs) reads an empty field's text from
  the UI dump, where Android reports the content description; it skips the placeholder but not the name, so the field gets the value "From", and
  `compare` then drops a name equal to the value (#756) and finds an unnamed field.

These are readings, not a verdict: the verdict is the one above. A, B and C are reported as wrong-verdict faults; any change goes through the
judge-change process with a re-judge of every recorded sample and a second review.

## Before the run

- Port by a fresh porter (#832): the rule list `RULES.md` (39 rows, all filled), two launches (both 12 of 12 reached; the first showed the header over
  dialog scrims, fixed by the original's z-order). Typecheck `TSC-OK` outside the repository. The lane's `check.sh` had a path fault
  (`--strip-components=3`) and never reached tsc; the porter ran a corrected copy and logged it.
- No-copy audit (#832): the 43 port values that are in the captures and not literally in the source are Tailwind classes of the original.
- The registration said add-invalid shows "the two messages"; the original's code gives three (amount, category, description), the third below the
  first screen. The flow is unaffected.
- The web-side pre-check (two web captures identical) cannot show a fault of the reference side such as A: both captures hold the same span.
