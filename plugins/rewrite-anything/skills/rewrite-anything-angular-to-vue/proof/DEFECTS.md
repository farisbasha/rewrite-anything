# Planted defects: angular-to-vue (Conduit, Angular 21 to Vue 3.5)

The 22 defects of [PREREG.md](PREREG.md), written there before the port, each planted alone in a fresh copy of the final port, built like
the port (`fetch-assets.mjs`, then `vite build`), captured with the proof's own `rwa web capture` and judged against the original captured
twice: **structure** (the element tree), **pixel** with the default thresholds (`--tolerant`) and **strict pixel** (budget = the noise floor
of the original, 0 px). "Caught" = at least one check fails the state named in the pre-registration. A control comes first: the port
unchanged, built and judged the same way on four states, passes all three checks, so a "caught" is the defect and not the build. No
defect, state, threshold or tolerance was changed after a result.

Control (`control-unchanged`, the port as it is, states home, editor-filled, login-invalid and reload-signed-in): structure pass,
pixel pass, strict pixel pass.

| Id | Defect | State | Expected | Structure | Pixel | Strict pixel | Result | Why missed |
|---|---|---|---|---|---|---|---|---|
| text-changed | "Global Feed" reads "Global Feeds" | home | caught | fail | fail | fail | caught |  |
| element-missing | "Read more..." removed from each preview | home | caught | fail | fail | fail | caught |  |
| outline-class-swapped | the heart button gets `btn-outline-secondary` instead of `btn-outline-primary` | home | caught | fail | fail | fail | caught |  |
| nbsp-removed | the `&nbsp;` between the icon and "New Article" removed | home-signed-in | caught | fail | fail | fail | caught |  |
| space-kept | a space written between the heart icon and the slot, where Angular drops the whitespace-only node | home | missed | pass | pass | pass | missed | as predicted: Angular drops the whitespace-only text node before `<ng-content>`, the port keeps one space, but the projected count text starts with its own space and HTML collapses the two spaces into one; the drawn page and the element tree are the same. Background in rule `check.02`. |
| errors-sorted | the error list iterates the keys sorted instead of in the API's order | editor-invalid | caught | fail | fail | fail | caught |  |
| enter-adds-no-tag | the tag field listens to Space instead of Enter | editor-filled | caught | fail | fail | fail | caught |  |
| page-offset-wrong | page 2 asks for offset 20 instead of 10 | home-page-2 | caught | fail | fail | fail | caught |  |
| login-errors-dropped | the 422 of the sign-in request not shown | login-invalid | caught | fail | fail | fail | caught |  |
| favorite-no-redirect | a heart tapped while signed out stays on the home page | favorite-signed-out | caught | fail | fail | fail | caught |  |
| token-header-missing | the fetch wrapper sends no `Authorization` header | your-feed | caught | fail | fail | fail | caught |  |
| guard-missing | `/settings` without the signed-in guard | settings-signed-out | caught | fail | fail | fail | caught |  |
| reverse-guard-missing | `/login` without the guard that refuses signed-in visitors | login-signed-in | caught | fail | fail | fail | caught |  |
| initializer-not-awaited | the app mounted before the stored token is checked | reload-signed-in | caught | fail | fail | fail | caught |  |
| novalidate-missing | the forms rendered without `novalidate` (Angular's forms module adds it) | login-bad-email | caught | fail | fail | fail | caught |  |
| required-trims | the form's required check trims the value | register-blank-password | caught | fail | fail | fail | caught |  |
| home-active-everywhere | the signed-in Home link active without exact matching | settings-filled | caught | fail | fail | fail | caught |  |
| header-reads-once | the header reads the user once when mounted instead of following the store | home-signed-in | caught | fail | fail | fail | caught |  |
| date-format-default | the `longDate` pipe replaced by the browser's default date format | article | caught | fail | fail | fail | caught |  |
| comment-box-kept | the comment box keeps the posted text | article-signed-in-comment | caught | pass | fail | fail | caught |  |
| own-profile-missed | own profile shows Follow instead of Edit Profile Settings | profile-own-signed-in | caught | fail | fail | fail | caught |  |
| markdown-unsanitised | the article body rendered with `v-html` without the sanitiser | article | missed | pass | pass | pass | missed | as predicted: the fixture article body holds no markup a sanitiser removes, so the HTML is the same with or without DOMPurify. Only a review or a unit test with hostile markdown sees it (rule `pipe.04`). |

**20 of 22 caught.** Every row matches its pre-registered expectation: the two expected misses (`space-kept`,
`markdown-unsanitised`) are missed, and `comment-box-kept` is caught by the two pixel checks only, as predicted (the structure check does
not read a textarea's value).

How it ran: [web-mutants.yml run 50678824976](https://github.com/farisbasha/rewrite-anything/actions/runs/50678824976) on a GitHub-hosted
ubuntu runner (Chrome of the image, node 22), desktop viewport 1280, on commit 4d852126 of the port branch, the same port as the hosted
proof run 50678803633 (20 December 2026). Raw table: [results/mutants.tsv](results/mutants.tsv).
Reproduce: `RWA=dist/src/cli.js CHROME_BIN=... bash packs/angular-to-vue/examples/conduit/mutants.sh <workdir>`.

## Re-run on `main` after the judge changes of 23 December

The judge changed on 23 December 2026 in four ways that touch a planted-defect table: a defect counts as caught only through
failures beyond the control run (#999, new label "already failing in control"), link names come from the image's `alt` (#971), a
form field's current value is compared when one side is empty (#972), and heading levels are compared (#991). All 22 defects were
run again with the judge of `main` (`ab4af7be`), the same port and the same defects: hosted run
[51351779987](https://github.com/farisbasha/rewrite-anything/actions/runs/51351779987) (23 December 2026, UTC).

**Unchanged: 20 of 22 caught, 2 missed, 0 already failing in control, 0 errors.** The control (the unchanged port) passes all three checks, so the control-relative rule of #999 changes nothing here, and no verdict of any row differs from the table above.
