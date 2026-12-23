# Planted defects: html-to-react (EduMaster, hand-written HTML, CSS and JavaScript to React 19)

The twenty defects of [PREREG.md](PREREG.md), written before the port, each planted alone in a fresh copy of the finished port by
[examples/edumaster/mutants.sh](../examples/edumaster/mutants.sh), built like the port (`tsc --noEmit`, `vite build`, then the
original's photographs added as `build-port.sh` does), captured with the proof's own flow steps at both viewports (384 px phone,
1280 px desktop) and judged against the original captured twice: **structure**, **pixel** with the default thresholds
(`--tolerant`), **strict pixel** (budget = the noise floor of the original) and the **console** check. Each column is the worse of
the two viewports. "Caught" = at least one check fails a state. "Error" = the state could not be captured or the copy did not
build: the harness could not judge it. No defect, threshold or tolerance was changed after a result. A control comes first:
the port unchanged, built and judged the same way over the seventeen states the defects touch, must pass all four checks.

GitHub-hosted runs of `web-mutants.yml` on the branch, port as submitted:

- [50702141513](https://github.com/farisbasha/rewrite-anything/actions/runs/50702141513) (21 December 2026, commit a407ed2d, the
  port tree of the hosted proof run 50684441189): the table below, raw cells in [results/mutants.tsv](results/mutants.tsv).
- 50690994035 ([results/mutants-50690994035.tsv](results/mutants-50690994035.tsv)): the control passed all four checks; the same
  verdicts as below except `search-url-ignored`, whose planted line did not compile (`TS2873: This kind of expression is always
  falsy`): an error of the planting, not a result. The planting was rewritten to read another parameter (the defect, "the
  courses page does not read `?search=` on load", unchanged) and the whole table run again.
- 50678885684: started on the port before PORT-LOG 11 and cancelled (PORT-LOG 13); no result is used.

Control (`control-unchanged`, the port as it is, seventeen states at both viewports): structure pass, pixel pass, strict pixel
pass, console pass.

| Id | Defect | State | Expected | Structure | Pixel | Strict pixel | Console | Result | Why |
|---|---|---|---|---|---|---|---|---|---|
| detail-nav-unmapped | a detail page no longer marks its list page active in the navbar | courses-card | caught | fail | fail | fail | pass | caught |  |
| scroll-top-missing | the scroll-to-top button is never created | home-scrolled | caught | fail | fail | fail | pass | caught |  |
| counter-no-suffix | the counters drop their `+` suffix | home-scrolled | caught | fail | fail | fail | pass | caught |  |
| year-hard-coded | the footer year is the year written in the markup (2025), not the clock's | contact-newsletter | caught | fail | fail | fail | pass | caught |  |
| search-param-renamed | the home search form sends `q` instead of `search` | home-search | caught | error | error | error | fail | error | the planted line renames the field, so the flow's own step (type into `.hero__search input[name=search]`) finds no field and the state is not captured; the console check fails it. Not captured = error, neither caught nor missed (the not-loaded rule, #650). A proof of such a port would fail this state, but no comparison judged it. |
| search-url-ignored | the courses page does not read `?search=` on load | courses-search-url | caught | fail | fail | fail | pass | caught |  |
| search-case-sensitive | the search lower-cases the cards but not the typed text | courses-search | caught | fail | fail | fail | pass | caught |  |
| filter-shows-all | a category filter shows every course | courses-filter | caught | fail | fail | fail | pass | caught |  |
| card-click-dead | a click on a card's text no longer opens the detail page | courses-card | caught | fail | fail | fail | pass | caught |  |
| drawer-ignores-escape | Escape no longer closes the mobile drawer | menu-escape | caught | fail | fail | fail | pass | caught |  |
| theme-not-stored | the theme is not saved, so the next page is light | theme-persists | caught | fail | fail | fail | pass | caught |  |
| theme-icon-stale | the moon icon stays after switching to dark | theme-dark | caught | pass | fail | fail | pass | caught |  |
| faq-no-toggle | a click on a question does not open its answer | faq-open | caught | fail | fail | fail | pass | caught |  |
| required-message-changed | the required message reads "This field is required" without the full stop | contact-empty | caught | fail | fail | fail | pass | caught |  |
| min-length-off | the message rule checks 5 characters instead of 10 | contact-short | caught | fail | fail | fail | pass | caught |  |
| form-not-reset | the contact form keeps its values after a successful submit | contact-sent | caught | pass | fail | fail | pass | caught |  |
| novalidate-added | the contact form gets `noValidate`, so the script, not the browser, judges the e-mail without `@` | contact-native-email | caught | fail | fail | fail | pass | caught |  |
| validation-everywhere | the footer newsletter form is validated on pages whose file did not load the validation script | blog-newsletter | caught | fail | fail | fail | pass | caught |  |
| optional-phone-checked | the phone rule runs on an empty optional field | contact-empty | caught | fail | fail | fail | pass | caught |  |
| success-message-missing | the success message is never shown | contact-sent | missed | pass | pass | pass | pass | missed | as predicted: the original hides its success message again after 5 s, before the capture settles, so neither side shows it (PREREG "Not compared"). |

## Summary

**18 of 19 judged defects caught, 1 missed as predicted, 1 error.** The control passed all four checks over its
seventeen states at both viewports.

- Every judged row matches its pre-registered expectation: `success-message-missing` is the one expected miss (the original's
  5 s timer hides the message before the capture, PREREG "Not compared").
- `search-param-renamed` is an **error**, not a catch: its planted line renames the field the flow types into, so the flow step
  finds nothing and the state is not captured (structure, pixel and strict pixel: not captured; console: fail). The defect itself,
  the home search sending `q`, was not judged by a comparison. Sending `q` means renaming that field, so this flow cannot judge
  this defect; the pre-registration's "each caught or missed with a reason" is not met for this row, and it is reported as is.
- `theme-icon-stale` and `form-not-reset` are caught by the two pixel checks only; the structure check passes both.

Reproduce: dispatch `web-mutants.yml` with `example=packs/html-to-react/examples/edumaster`, or run
`RWA=dist/src/cli.js CHROME_BIN=... bash packs/html-to-react/examples/edumaster/mutants.sh <workdir>`.

## Re-run on `main` after the judge changes of 23 December

The judge changed on 23 December 2026 in four ways that touch a planted-defect table: a defect counts as caught only through
failures beyond the control run (#999, new label "already failing in control"), link names come from the image's `alt` (#971), a
form field's current value is compared when one side is empty (#972), and heading levels are compared (#991). All 20 defects were
run again with the judge of `main` (`ab4af7be`), the same port and the same defects: hosted run
[51359838520](https://github.com/farisbasha/rewrite-anything/actions/runs/51359838520) (23 December 2026, UTC).

**Unchanged: 18 of 20 caught, 1 missed, 0 already failing in control, 1 errors.** The control (the unchanged port) passes all three checks, so the control-relative rule of #999 changes nothing here, and no verdict of any row differs from the table above.
