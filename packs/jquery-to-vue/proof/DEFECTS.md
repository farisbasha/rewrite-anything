# Planted defects

Each defect went into a fresh copy of the Vue port, one at a time; the copy was built with the port's own build steps, the states it
touches were captured with the proof's own flow steps (the mock reset before each run, and the writing states that come before a
state in the flow replayed first, in flow order, `done-when.05`), then judged against the jQuery original captured twice on the same
runner. "Caught" = at least one of the proof's checks fails a state (structure, default pixel, or strict pixel at the noise floor);
the three verdicts of every row are in [results/mutants.tsv](results/mutants.tsv). Runner:
[examples/job-listing/mutants.sh](../examples/job-listing/mutants.sh).

A control row comes first: the port unchanged, built and judged the same way, over home, sign-in, the dashboard and the create,
update and delete path. It passes all three checks, so a "caught" below is the defect, not the build or the data.

## Hosted run 51165982593

| Id | Defect | Where | Expected finding | Result | Why missed |
|---|---|---|---|---|---|
| text-changed | "Sign Up" in the navigation reads "Signup" | src/components/PublicNav.vue | text differs on `home` | caught | |
| truncation-off-by-one | descriptions cut at 90 characters, not 91 like the original | src/pages/Home.vue | card text differs on `home` | caught | |
| parser-repair-ignored | a detail field nested as `<p><h6></h6>value</p>` (what the template string says, not what the browser builds) | src/pages/Single.vue | spacing differs on `single` | caught | |
| whitespace-condensed | Vue's default `whitespace: 'condense'` instead of `'preserve'` (`dom.03`) | vite.config.ts | the navigation links touch on `home` | caught | |
| carousel-next-ignored | the carousel's next arrow does nothing | src/components/BootstrapCarousel.vue | first slide still shown on `carousel-next` | caught | |
| guard-missing | the dashboard no longer sends a signed-out visitor to sign-in | src/pages/Dashboard.vue | dashboard instead of sign-in on `dashboard-signed-out` | caught | |
| signin-ignores-admin | sign-in lets any known user in, not only admins | src/pages/SignIn.vue | none on the flow's states | missed | The flow signs in only as the admin, so letting non-admins in changes no captured state; the original reports a refused sign-in with `alert()`, which a flow cannot read. |
| no-fade | Create Job no longer fades the table out | src/pages/Dashboard.vue | table and form both shown on `create-open` | caught | |
| out-in-fades | the form's fade-in starts 400 ms late, after the table's fade-out, as `mode="out-in"` would (`fade.04`) | src/fade.ts | a different frame on `create-open` | missed | Both fades are over 800 ms after the click and the flow captures at 900 ms, so the end state is the same. The frames in the middle of a fade are not compared (PREREG "Not compared"); a state captured 500 ms after the click would show it. |
| json-instead-of-form | jobs sent as JSON with the form content type | src/api.ts | the new job stored without its fields on `create-done` | caught | |
| list-not-emptied | the table is not emptied before it is reloaded | src/pages/Dashboard.vue | every job listed twice on `create-done` | caught | |
| option-value-sent | the create and update forms send the option's value ("1") instead of its text | src/pages/Dashboard.vue | none on the flow's states | missed | No captured state shows a job's type: the table lists id, title and company. The detail page would show it; the flow does not open it after a write. |
| select-bug-fixed | the update form no longer renames the selected job-type option | src/pages/Dashboard.vue | none for the flow's job | missed | The job the flow opens (job 2) is "Part Time", the text of the option that gets renamed, so renaming changes nothing visible. |
| delete-no-toast | no success message after a delete | src/pages/Dashboard.vue | message missing on `delete-done` | caught | |
| signup-admin | a new user is created as an admin | src/pages/SignUp.vue | the dashboard instead of sign-in on `signup-not-admin` | caught | |
| logout-keeps-user | Logout leaves the stored user in `localStorage` | src/pages/Dashboard.vue | none on screen | missed | Logout still goes to sign-in; what is kept is in `localStorage`, which no check reads. A later direct load of the dashboard would show it; the flow has none after logout. |

11 of 16 caught; 7 of the 11 are behaviour that a plain page load does not show (the carousel arrow, the sign-in guard, a fade, the
request encoding, a list not emptied, a missing message, a sign-up as admin). `carousel-next-ignored` was caught by the pixel checks
only: every slide is in the DOM on both sides, so the structure is the same. Four misses are the ones `jquery-to-react` has on the same flow; the fifth,
`out-in-fades`, shows that a timing difference of a fade (`fade.04`) is invisible to a flow that only captures after the fades end.

How it ran: the hosted workflow "Web seeded defects (hosted)", run 51165982593, `example=packs/jquery-to-vue/examples/job-listing`,
ref `jquery-to-vue/port`, 22 December 2026 (UTC), GitHub-hosted ubuntu with its Google Chrome, desktop 1280 x 900, the command
`RWA=dist/src/cli.js mutants.sh <workdir>`.

## Re-run on `main` after the judge changes of 23 December

The judge changed on 23 December 2026 in four ways that touch a planted-defect table: a defect counts as caught only through
failures beyond the control run (#999, new label "already failing in control"), link names come from the image's `alt` (#971), a
form field's current value is compared (#972), and heading levels are compared (#991). All 16 defects were run again with the
judge of `main` (`c1abf4e4`), the same port and the same defects: hosted run
[51330512972](https://github.com/farisbasha/rewrite-anything/actions/runs/51330512972) (23 December 2026, UTC).

**Unchanged: 11 of 16 caught, 5 missed, 0 already failing in control, 0 errors.** The control passes all three checks, so the
control-relative rule of #999 changes nothing here, and no verdict of any row differs from run 51165982593 (the committed
[results/mutants.tsv](results/mutants.tsv) is the same rows). The newer checks catch nothing more on this flow: the five misses
(`signin-ignores-admin`, `out-in-fades`, `option-value-sent`, `select-bug-fixed`, `logout-keeps-user`) change no state the flow
captures, for the reasons in the table above.
