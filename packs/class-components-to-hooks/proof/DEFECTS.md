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
| reset-deps-narrowed | the effect that stands for `componentWillReceiveProps` depends on `props.currentUser` instead of `props` | port/src/components/Settings.js | lifecycle.05 | missed | No state re-renders the form with a new props object but the same user: typing changes only the form's own state, and on submit `connect` does not re-render Settings (PORT-LOG 3). The only re-render the flow reaches (the user cleared in settings-error) fires both versions, and both copy nothing. |
| seeded-in-effect | the form seeded from props in an effect after the first render instead of a lazy initial state | port/src/components/Settings.js | state.02 | missed | The effect copies the user right after the first paint, so the settled page is the same; the first, empty render is under "Not compared" (intermediate renders). |
| comment-not-emptied | the comment field is not emptied after the post | port/src/components/Article/CommentInput.js | state.04 | caught | article-comment, pixel checks only. The structure check passes with no finding (23 of 23 elements matched) although the capture records the field's value; cause not confirmed, left for a comparator issue (the judge is not changed here). |
| redirect-runs-once | the redirect effect with an empty dependency list (runs once, at mount) | port/src/components/App.js | lifecycle.04 | caught | home-signed-in and logout (structure and pixel): the sign-in and the logout no longer leave the page. |
| login-unload-dropped | Login's unmount no longer dispatches its unload action | port/src/components/Login.js | lifecycle.03 | missed | The action clears the auth form's fields in Redux. No state comes back to the sign-in or sign-up form in the same page load after leaving it, so the kept fields are never drawn. |
| override-not-passed | ProfileFavorites passes its tabs under a prop name Profile does not read | port/src/components/ProfileFavorites.js | structure.02 | caught | profile-favorites and profile-tab-switch (structure and pixel): Profile's own tabs are shown, "My Articles" active. |
| profile-deps-added | Profile's load effect depends on the route's username (a "correct" list the class did not have) | port/src/components/Profile.js | lifecycle.07 | missed | The username never changes while one Profile stays mounted in the flow (each profile state opens its own address; the tab switch mounts ProfileFavorites), so the extra dependency never fires. |

**4 of 8 caught, 4 missed, 0 errors**; the control passes all three checks. One catch (`comment-not-emptied`) is made by the pixel
checks only. The four misses are all differences the flow never reaches: a re-render, an intermediate render, a return to a page, a
route change within one mount. Each is a real class-to-hooks mistake that the rules in `mappings/` still cover, but this proof does
not show them; more flow states (for example sign-in, leave, come back to `/login`; `/@anna` then a link to `/@ben`) would.

Defects were planted and judged on the desktop viewport only.

How it ran: hosted workflow "Web seeded defects (hosted)" (GitHub ubuntu runner, Chrome of the image), run 51174650281,
22 December 2026, on branch `hooks-pack/port` at 33236f51. An earlier run, 51165134389 on the first port commit, scored the same
for the seven defects it could build (3 caught, 3 missed); `login-unload-dropped` and `override-not-passed` did not build there
(react-scripts 1 under `CI=true` fails on an unknown `eslint-disable` rule name and on unused names, PORT-LOG 16) and were
rewritten to keep every name used.
