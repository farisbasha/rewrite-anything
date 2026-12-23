# Planted defects: angularjs-to-vue (Conduit, AngularJS 1.5.11 to Vue 3.5)

The 27 defects of [PREREG.md](PREREG.md), written there before the port, each planted alone in a fresh copy of the final port, built like
the port (`main.css` next to `index.html`, then `vite build`), captured with the proof's own flow steps through `rwa web capture` and judged
against the original captured twice: **structure** (the element tree), **pixel** with the default thresholds (`--tolerant`) and **strict
pixel** (budget = the noise floor of the original, 0 px). "Caught" = at least one check fails the state named in the pre-registration. A
control comes first: the port unchanged, built and judged the same way, passes all three checks, so a "caught" is the defect and not the
build. A patch whose text is not found stops the script, so a defect that was not planted is never scored as missed. No defect, state,
threshold or tolerance was changed after a result.

Control (`control-unchanged`, the port as it is, states home, article, editor-filled, login-invalid and reload-signed-in): structure pass,
pixel pass, strict pixel pass.

| Id | Defect | State | Expected | Structure | Pixel | Strict pixel | Result | Why missed |
|---|---|---|---|---|---|---|---|---|
| text-changed | "Global Feed" reads "Global Feeds" | home | caught | fail | fail | fail | caught |  |
| element-missing | "Read more..." removed from each preview | home | caught | fail | fail | fail | caught |  |
| outline-class-swapped | the heart button gets `btn-outline-secondary` instead of `btn-outline-primary` | home | caught | fail | fail | fail | caught |  |
| lowercase-dropped | the brand drawn as `appName` without the `lowercase` filter | home | caught | fail | fail | fail | caught |  |
| nbsp-removed | the `&nbsp;` between the icon and "New Article" removed | home-signed-in | caught | fail | fail | fail | caught |  |
| buttons-whitespace-dropped | the whitespace-only text between `<follow-btn>` and `<favorite-btn>` dropped (Vue's default `whitespace: 'condense'` removes such a node when it holds a newline) | article | caught | pass | pass | pass | missed | NOT as predicted: the defect is planted (the build ran and the control passes), but the gap between the two buttons does not come only from the text between `<follow-btn>` and `<favorite-btn>`. The original's `follow-btn.html` ends with `</button>` and a newline, so `<follow-btn>` holds a trailing whitespace node after its button, which draws the gap on its own; the port keeps that node (`vite/ng-whitespace.js`, rule `check.01`). With the outer text removed the page is drawn the same. The prediction overlooked the template's own trailing newline. |
| errors-sorted | the error list iterates the keys sorted instead of in the API's order | register-invalid | caught | fail | fail | fail | caught |  |
| enter-adds-no-tag | Enter in the tag field adds no tag | editor-filled | caught | fail | fail | fail | caught |  |
| page-offset-wrong | page 2 asks for offset 20 instead of 10 | home-page-2 | caught | fail | fail | fail | caught |  |
| login-errors-dropped | the 422 of the sign-in request not shown | login-invalid | caught | fail | fail | fail | caught |  |
| favorite-no-redirect | a heart tapped while signed out stays on the home page | favorite-signed-out | caught | fail | fail | fail | caught |  |
| follow-no-redirect | Follow tapped while signed out stays on the article | follow-signed-out | caught | fail | fail | fail | caught |  |
| token-header-missing | the fetch wrapper sends no `Authorization` header | home-signed-in | caught | fail | fail | fail | caught |  |
| list-ignores-new-config | the list reads its configuration once and does not follow a new one (`$broadcast('setListTo')` not ported) | global-feed-signed-in | caught | fail | fail | fail | caught |  |
| click-not-prevented | the `<a href="">` tabs and tags do not cancel the browser's navigation (AngularJS's `a` directive did) | home-tag | caught | fail | fail | fail | caught |  |
| settings-guard-missing | `/settings` without the `ensureAuthIs(true)` check | settings-signed-out | caught | fail | fail | fail | caught |  |
| reverse-guard-missing | `/login` without the `ensureAuthIs(false)` check | login-signed-in | caught | fail | fail | fail | caught |  |
| app-resolve-not-awaited | the route entered before the stored token is checked (the abstract state's `verifyAuth` not awaited) | reload-signed-in | caught | fail | fail | fail | caught |  |
| editor-slug-ignored | the editor with a slug starts empty (its article `resolve` dropped) | editor-edit-own | caught | fail | fail | fail | caught |  |
| new-article-active-exact | the New Article link active only on the exact address `/#/editor/` | editor-edit-own | caught | fail | fail | fail | caught |  |
| otherwise-missing | the catch-all route removed | unknown-route-deep | caught | fail | fail | fail | caught |  |
| date-format-default | the `longDate` filter replaced by the browser's default date format | article | caught | fail | fail | fail | caught |  |
| comment-box-kept | the comment box keeps the posted text | article-signed-in-comment | caught | pass | fail | fail | caught |  |
| own-profile-missed | own profile shows Follow instead of Edit Profile Settings | profile-favorites-signed-in | caught | fail | fail | fail | caught |  |
| hidden-node-removed | the hidden error list removed with `v-if` instead of hidden with the `ng-hide` class | login | missed | pass | pass | pass | missed | as predicted: the error list is hidden with `ng-hide` while empty, so removing it with `v-if` changes nothing drawn and no element the structure check compares. |
| resolve-to-mounted | the article fetched after the page is drawn (`onMounted`) instead of before the route is entered | article | missed | pass | pass | pass | missed | as predicted: the settled page is the same; only the first frames differ, and the judge compares the settled screen. |
| markdown-unsanitised | the article body rendered with `v-html` without escaping raw HTML (`sanitize: true` dropped) | article | missed | pass | pass | pass | missed | as predicted: the fixture article body holds no raw HTML, so the output is the same with or without `sanitize: true`. Only a review or a unit test with hostile markdown sees it. |

**23 of 27 caught.** 26 of 27 rows match their pre-registered expectation: the three expected misses (`hidden-node-removed`,
`resolve-to-mounted`, `markdown-unsanitised`) are missed, and `comment-box-kept` is caught by the two pixel checks only, as predicted.
One row does not match: `buttons-whitespace-dropped` was expected caught and is **missed** (reason in the table). It stays a miss; the
defect was not rewritten to make it visible.

How it ran: [web-mutants.yml run 50980590911](https://github.com/farisbasha/rewrite-anything/actions/runs/50980590911) on a GitHub-hosted
ubuntu runner (Chrome of the image, node 22), desktop viewport 1280, on commit d118abaa of the port branch (22 December 2026). Raw table:
[results/mutants.tsv](results/mutants.tsv).
Reproduce: `RWA=dist/src/cli.js CHROME_BIN=... bash packs/angularjs-to-vue/examples/conduit/mutants.sh <workdir>`.

## Re-run on `main` after the judge changes of 23 December

The judge changed on 23 December 2026 in four ways that touch a planted-defect table: a defect counts as caught only through
failures beyond the control run (#999, new label "already failing in control"), link names come from the image's `alt` (#971), a
form field's current value is compared when one side is empty (#972), and heading levels are compared (#991). All 27 defects were
run again with the judge of `main` (`ab4af7be`), the same port and the same defects: hosted run
[51351833585](https://github.com/farisbasha/rewrite-anything/actions/runs/51351833585) (23 December 2026, UTC).

**Unchanged: 23 of 27 caught, 4 missed, 0 already failing in control, 0 errors.** The control (the unchanged port) passes all three checks, so the control-relative rule of #999 changes nothing here, and no verdict of any row differs from the table above.
