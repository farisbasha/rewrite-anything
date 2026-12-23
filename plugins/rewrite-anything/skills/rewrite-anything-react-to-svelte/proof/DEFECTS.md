# Planted defects: react-to-svelte (Conduit, React 19 + Vite 7 to Svelte 5 + SvelteKit)

The twenty defects of [PREREG.md](PREREG.md), written there before the port, each planted alone in a fresh copy of the final port by
[examples/conduit/mutants.sh](../examples/conduit/mutants.sh), built like the port (`vite build`), captured with the proof's whole
flow (every state, in order, the mock API reset before each capture run) on the desktop viewport (1280 px) and judged against the
original captured twice: **structure**, **pixel** with the default thresholds (`--tolerant`) and **strict pixel** (budget = the noise
floor of the original). "Caught" = at least one check fails a state that was captured. "Error" = nothing could be judged. A control
comes first: the port unchanged, built and judged the same way, must pass all three checks. No defect, state, threshold or tolerance
was changed after a result.

Hosted runs of `web-mutants.yml` on the branch `react-to-svelte/port`:

- [50711516138](https://github.com/farisbasha/rewrite-anything/actions/runs/50711516138) (21 December 2026, commit 2d1ee3e6, the
  port tree of the branch proof run 50701011174): the table below, raw cells in [results/mutants.tsv](results/mutants.tsv).
- 50701014407 (commit 41124fb3, the same port tree): the same cells except `auth-not-reactive`, scored `error` by the runner of
  that time (see the amendment of 21 December in PREREG.md).
- 50692454292: the port before its forms used `bind:value` (PORT-LOG 15); `auth-not-reactive` `error` there too. Not used.

Control (`control-unmodified`, the port as it is, every state of the flow): structure pass, pixel pass, strict pixel pass.

| Id | Defect | State | Expected | Structure | Pixel | Strict pixel | Result | Why |
|---|---|---|---|---|---|---|---|---|
| offset-times-limit | the pagination sends `page * limit` as `offset` (the "obvious" fix of the original's page index) | home-page-2 | caught | fail | fail | fail | caught |  |
| list-effect-untracked | the list effect reads its inputs inside `untrack`, so it runs once and a tag tap does not refetch | home-tag | caught | fail | fail | fail | caught |  |
| active-page-stuck | the pagination keeps page 1 active after a page change | home-page-2 | caught | pass | fail | fail | caught |  |
| auth-not-reactive | the auth context holds a plain object instead of `$state`: signing in does not update the navigation | home-signed-in | caught | fail | fail | fail | caught | Caught on three captured states (`home-signed-in`, `home-signed-in-global`, `favorite`); the flow stopped part-way, five later states not captured (PREREG amendment of 21 December, runner change in 2d1ee3e6). |
| feed-tab-global | the feed tab is initialised to Global Feed and the effect that follows the auth state is removed | home-signed-in | caught | fail | fail | fail | caught |  |
| tab-effect-dropped | only the effect that follows the auth state is removed (the initial tab stays right) | logout | caught | fail | fail | fail | caught |  |
| logout-keeps-user | Logout clears `localStorage` but not the context | logout | caught | fail | fail | fail | caught |  |
| editor-guard-dropped | the editor's signed-out redirect is removed | editor-signed-out | caught | fail | fail | fail | caught |  |
| not-found-in-shell | the catch-all page is rendered inside the layout (header and footer shown) | not-found | caught | fail | fail | fail | caught |  |
| missing-article-stays | a 404 for an article does not redirect to the not-found page | article-missing | caught | fail | fail | fail | caught |  |
| markdown-as-text | the bio is rendered as text instead of through the Markdown renderer | profile | caught | fail | fail | fail | caught |  |
| default-avatar-dropped | a user without a picture gets an empty `src` instead of the default asset | profile-no-image | caught | fail | fail | fail | caught |  |
| login-error-hidden | the parent's error list does not receive the service error | login-error | caught | fail | fail | fail | caught |  |
| favorite-all-items | the favourite response is merged into every item of the list instead of the one with its slug | favorite | caught | fail | fail | fail | caught |  |
| follow-count-stale | the follow button flips its text but keeps the old count | follow | caught | fail | fail | fail | caught |  |
| comment-field-kept | the comment field is not emptied after posting | comment-posted | caught | pass | fail | fail | caught |  |
| settings-button-kept | the submit button of the settings form stays after submitting | settings-saved | caught | fail | fail | fail | caught |  |
| trash-on-all-comments | the comment delete button is shown on every comment, not only the user's own | article-signed-in | caught | pass | pass | pass | missed | **Wrong prediction** (registered as caught). The capture judges the top 1280 x 900 px of the page; on `article-signed-in` both captures compare 28 elements and 0 px differ, so the comment list (below the article body) is not in what was judged. Most likely the comments are below that height; the flow and the defect are kept as registered. |
| date-format-gb | dates are formatted with `en-GB` instead of `en` | home | caught | fail | fail | fail | caught |  |
| route-state-ignored | the article page ignores the route state and always fetches | article-from-list | missed | pass | pass | pass | missed | As predicted: the mock returns the same article as the list, so fetching instead of using the route state draws the same page. |

## Summary

**18 of 20 planted defects caught, 2 missed, 0 errors.**

- `route-state-ignored` is the predicted miss.
- `trash-on-all-comments` is a wrong prediction: registered as caught, missed. The registered state does not show the comment
  list in the part of the page the capture judges. A state scrolled to the comments would judge it; that is a change to the flow
  after the pre-registration, so it is not made here and the row stays missed.
- `active-page-stuck` and `comment-field-kept` are caught by the two pixel checks only (the structure check passes them).
- Every caught row fails the state registered for it in PREREG.md.

Reproduce: dispatch `web-mutants.yml` with `example=packs/react-to-svelte/examples/conduit`, or run
`RWA=dist/src/cli.js CHROME_BIN=... bash packs/react-to-svelte/examples/conduit/mutants.sh <workdir>`.

## Re-run on `main` after the judge changes of 23 December

The judge changed on 23 December 2026 in four ways that touch a planted-defect table: a defect counts as caught only through
failures beyond the control run (#999, new label "already failing in control"), link names come from the image's `alt` (#971), a
form field's current value is compared when one side is empty (#972), and heading levels are compared (#991). All 20 defects were
run again with the judge of `main` (`ab4af7be`), the same port and the same defects: hosted run
[51357884146](https://github.com/farisbasha/rewrite-anything/actions/runs/51357884146) (23 December 2026, UTC).

**Unchanged: 18 of 20 caught, 2 missed, 0 already failing in control, 0 errors.** The control (the unchanged port) passes all three checks, so the control-relative rule of #999 changes nothing here, and no verdict of any row differs from the table above.
