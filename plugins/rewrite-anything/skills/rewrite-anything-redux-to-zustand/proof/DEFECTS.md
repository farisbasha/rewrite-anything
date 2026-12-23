# Planted defects

A proof that cannot fail proves nothing. The eight defects and the state each was expected to show up in were fixed in
[PREREG.md](PREREG.md) ("Planted defects") before the port existed; two were registered as expected misses.

Each defect goes into a fresh copy of the final port, one at a time
([examples/react-boilerplate-cra/mutants.sh](../examples/react-boilerplate-cra/mutants.sh)). The copy is built with the proof's own
`build-port.sh`, the whole flow (13 states) is captured on the desktop viewport, and the result is judged against the original
captured twice: structure, pixel at the default thresholds, strict pixel at the noise floor (0 px), and the console check.
"Caught" = at least one of the three page checks fails a state on a loaded page and the control does not fail it (`scripts/web-proof/score-defects.mjs`); a row whose page checks print `error` is not judged. All verdicts: [results/mutants.tsv](results/mutants.tsv).

A control row comes first: the port unchanged, built and judged the same way. It passes all four checks, so a "caught" below is the
defect, not the build.

| Id | Defect | Where | Expected finding | Result | Why missed |
|---|---|---|---|---|---|
| latest-wins-dropped | no check that the call is still the newest before the answer is set (`async.01`) | port/src/app/pages/HomePage/Features/GithubRepoForm/slice/index.ts | repos-latest-wins | caught | |
| load-keeps-list | the load sets `loading` but keeps the list and the error (`store.02`) | same file | repos-not-found, repos-empty, repos-server-error, repos-network-error, repos-username-empty, repos-loading | caught | |
| loading-not-reset | the 404 branch leaves `loading` true (`store.02`) | same file | repos-not-found | caught | |
| theme-not-saved | the theme is not written to `localStorage` (`mw.02`) | port/src/app/pages/HomePage/Features/ThemeSwitch/index.tsx | theme-after-reload, not-found-dark | caught | |
| selector-new-object | two fields read with one selector that returns a new object, no `useShallow` (`select.02`) | port/src/app/pages/HomePage/Features/GithubRepoForm/index.tsx | every state of the form | error | Not judged. The crash (React error #185, the loop of `select.02`) fails the console check on the 12 states that render the form, but the page checks print `error` for the row, so by the repository's rule (`defects-md.py`, `score-defects.mjs`) it is neither caught nor missed and is left out of the judged count. |
| mount-load-dropped | the load at mount not ported (`async.05`) | same file | home | caught | |
| username-from-closure | the username read when the action is called instead of after the wait (`async.03`) | port/src/app/pages/HomePage/Features/GithubRepoForm/slice/index.ts | none (miss predicted) | missed | As registered: every `type` step sets the field once, so the value at the call and after the 500 ms wait are the same. A flow that types again inside the wait would show it. |
| debounce-dropped | the 500 ms delay dropped (`async.02`) | same file | none (miss predicted) | missed | As registered: the settled page is the same; only the number of requests differs, and requests are not compared. |

States that failed, from the compare files of the run (structure, default pixel and strict pixel fail the same states in every row):

- `latest-wins-dropped`: repos-latest-wins; as predicted.
- `load-keeps-list`: repos-not-found, repos-empty, repos-server-error, repos-network-error, repos-username-empty, repos-loading; as predicted.
- `loading-not-reset`: repos-not-found; as predicted.
- `theme-not-saved`: theme-after-reload, not-found-dark; as predicted.
- `selector-new-object`: the console check fails the 12 states that render the form (all but not-found); the page checks print `error`, so the row is not judged (see the table).
- `mount-load-dropped`: home-dark, home-light; **not the predicted state**: `home` passed. On the desktop the form is below the first screen of `home` (the input at y 1038 of 900), so the missing list is outside what is compared there; `home-dark` and `home-light` are scrolled to the theme radios, which brings the list into the screen. The predicted state missed it, two others caught it (PREREG "Amendments" records the first-screen limit).

**5 of 7 judged defects caught, 2 missed (both predicted in the pre-registration), 1 not judged (`selector-new-object`, error)**; the control passes all four checks. `node scripts/web-proof/score-defects.mjs` on the run's files: caught 5, already failing in control 0, missed 2, error 1.

- The four checks per caught defect: `latest-wins-dropped`, `load-keeps-list`, `loading-not-reset`, `theme-not-saved` and
  `mount-load-dropped` fail structure, default pixel and strict pixel, and pass the console check (no error is logged; the page is
  wrong).
- `selector-new-object` crashes: the first state's page logs React's minified error #185 ("Maximum update depth exceeded", the
  Zustand 5 loop of `select.02`) as a console error and an uncaught exception and the form is not drawn. The console check fails
  on 12 states; the three page checks print `error` for the row, which the repository counts as not judged. The prediction
  ("every state of the form") is met by the console check only, so it is not counted as a catch.

Defects were planted and judged on the desktop viewport only.

How it ran: hosted workflow "Web seeded defects (hosted)" (GitHub ubuntu runner, Chrome of the image), run
[51277688737](https://github.com/farisbasha/rewrite-anything/actions/runs/51277688737), 23 December 2026, on branch
`redux-to-zustand-port` at 8f59cfd1 (port tree 8bb299ea, the tree of the proof run below).

## Re-run on `main` after the judge changes of 23 December

The judge changed on 23 December 2026 in four ways that touch a planted-defect table: a defect counts as caught only through
failures beyond the control run (#999, new label "already failing in control"), link names come from the image's `alt` (#971), a
form field's current value is compared when one side is empty (#972), and heading levels are compared (#991). All 8 defects were
run again with the judge of `main` (`ab4af7be`), the same port and the same defects: hosted run
[51365135126](https://github.com/farisbasha/rewrite-anything/actions/runs/51365135126) (23 December 2026, UTC).

**Unchanged: 5 of 8 caught, 2 missed, 0 already failing in control, 1 errors.** The control (the unchanged port) passes all three checks, so the control-relative rule of #999 changes nothing here, and no verdict of any row differs from the table above.
