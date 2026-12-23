# Planted defects

A proof that cannot fail proves nothing. The kinds of defect are fixed in [PREREG.md](PREREG.md) ("Pass criteria") before the port
existed; the individual defects below were chosen with the port, so no per-defect prediction was registered: the "Targets" column
names the rule each defect breaks, not a predicted finding.

Each defect goes into a fresh copy of the final port, one at a time ([examples/conduit/mutants.sh](../examples/conduit/mutants.sh)).
The copy is built like the port (same lockfile, react-scripts 1.1.1 under `CI=true`), the whole flow of the proof is captured on the
desktop viewport, and the result is judged three ways against the original captured twice: structure, pixel at the default
thresholds, and strict pixel at the noise floor (0 px). "Caught" = at least one check fails a state. All verdicts:
[results/mutants.tsv](results/mutants.tsv).

A control row comes first: the port unchanged, built and judged the same way. It passes all three checks, so a "caught" below is the
defect, not the build.

| Id | Defect | Where | Targets | Result | Failing states / why missed |
|---|---|---|---|---|---|
| setstate-replaced | the field setter replaces the form state instead of merging one field into it | port/src/components/Settings.js | state.01 | caught | settings-error (structure and pixel): emptying the username drops the other fields. |
| reset-deps-narrowed | the effect that stands for `componentWillReceiveProps` depends on `props.currentUser` instead of `props` | port/src/components/Settings.js | lifecycle.05 | caught | settings-reopened (structure and pixel, PREREG amendment 2): the Settings link clicked again re-renders the form's parent with the same user; the original copies the user back over the typed bio, the mutant keeps the typed bio. Missed in the first run (no state re-rendered the form with the same user). |
| seeded-in-effect | the form seeded from props in an effect after the first render instead of a lazy initial state | port/src/components/Settings.js | state.02 | missed | The effect copies the user right after the first paint, so the settled page is the same; the first, empty render is under "Not compared" (intermediate renders). No state targets it (amendment 2). |
| comment-not-emptied | the comment field is not emptied after the post | port/src/components/Article/CommentInput.js | state.04 | caught | article-comment, pixel checks only. The structure check passes with no finding (23 of 23 elements matched) although the capture records the field's value; cause not confirmed, left for a comparator issue (the judge is not changed here). |
| redirect-runs-once | the redirect effect with an empty dependency list (runs once, at mount) | port/src/components/App.js | lifecycle.04 | caught | home-signed-in and logout (structure and pixel): the sign-in and the logout no longer leave the page. |
| login-unload-dropped | Login's unmount no longer dispatches its unload action | port/src/components/Login.js | lifecycle.03 | caught | login-error-to-register (structure and pixel, amendment 3). The original (and the port, 0 px) shows the sign-up form without the 422 error line, the unload having emptied `errors`; the run keeps no mutant screenshot, so the error line that stays is the expected cause, not seen. The state amendment 2 added for it, login-to-register, does not separate it (0 px): the typed email and password show in the sign-up form on the original too (amendment 3). |
| override-not-passed | ProfileFavorites passes its tabs under a prop name Profile does not read | port/src/components/ProfileFavorites.js | structure.02 | caught | profile-favorites and profile-tab-switch (structure and pixel): Profile's own tabs are shown, "My Articles" active. |
| profile-deps-added | Profile's load effect depends on the route's username (a "correct" list the class did not have) | port/src/components/Profile.js | lifecycle.07 | caught | profile-to-own (structure and pixel, amendment 2): from `/@anna` the header's link to `/@jake` keeps the same Profile mounted; the original keeps anna's page, the mutant loads jake. |

**7 of 8 caught, 1 missed, 0 errors**; the control passes all three checks. One catch (`comment-not-emptied`) is made by the pixel
checks only. Each new catch fails exactly the state pre-registered for it and no other state.

| | run 51174650281 (21 states) | run 51280570397 (25 states, amendments 2 and 3) |
|---|---|---|
| caught | 4 of 8 | **7 of 8** |
| missed | reset-deps-narrowed, seeded-in-effect, login-unload-dropped, profile-deps-added | seeded-in-effect |
| control | pass | pass |

The one miss is a difference only in an intermediate render, which the proof does not compare. Between the two runs the flow gained
four states (`login-to-register`, `login-error-to-register`, `settings-reopened`, `profile-to-own`); the port and the defects are
unchanged. An intermediate run, 51274067307 (24 states, before amendment 3), caught 6 of 8: `login-unload-dropped` was still missed
there, which is why amendment 3 added `login-error-to-register`.

Defects were planted and judged on the desktop viewport only.

How it ran: hosted workflow "Web seeded defects (hosted)" (GitHub ubuntu runner, Chrome of the image), run 51280570397,
23 December 2026, on branch `more-states/hooks`. The first run, 51174650281 (22 December 2026, branch `hooks-pack/port` at
33236f51), scored 4 of 8 with the same defects; an earlier one, 51165134389 on the first port commit, scored the same for the seven
defects it could build (3 caught, 3 missed); `login-unload-dropped` and `override-not-passed` did not build there (react-scripts 1
under `CI=true` fails on an unknown `eslint-disable` rule name and on unused names, PORT-LOG 16) and were rewritten to keep every
name used.

## Re-run on `main` after the judge changes of 23 December

The judge changed on 23 December 2026 in four ways that touch a planted-defect table: a defect counts as caught only through
failures beyond the control run (#999, new label "already failing in control"), link names come from the image's `alt` (#971), a
form field's current value is compared when one side is empty (#972), and heading levels are compared (#991). All 8 defects were
run again with the judge of `main` (`c1abf4e4`), the same port, flow (25 states) and defects: hosted run
[51330494611](https://github.com/farisbasha/rewrite-anything/actions/runs/51330494611) (23 December 2026, UTC).

**Unchanged: 7 of 8 caught, 1 missed (`seeded-in-effect`), 0 already failing in control, 0 errors.** The control passes all three
checks, so the control-relative rule of #999 changes nothing here, and every row has the verdicts of run 51280570397.
`comment-not-emptied` is still caught by the two pixel checks only: on `article-comment` the structure check still passes with no
finding (23 of 23 elements matched), so #972 does not turn it on for this defect. The cause stays unconfirmed; it is left for a
comparator issue (the judge is not changed in this lane).
