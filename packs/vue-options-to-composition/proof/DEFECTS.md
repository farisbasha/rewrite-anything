# Planted defects

Each defect went into a fresh copy of the port, one at a time; the copy was built with the proof's own `build-port.sh`, the states it
touches were captured with the proof's own flow steps, then judged against the Options API original captured twice on the same
runner. "Caught" = at least one of the proof's checks fails a state: structure, default pixel, strict pixel at the noise floor, or
the console check (`pageChecks.console`). The four verdicts of every row are in [results/mutants.tsv](results/mutants.tsv). Runner:
[examples/homer/mutants.sh](../examples/homer/mutants.sh).

A control row comes first: the port unchanged, built and judged the same way, over `home`, the three scrolled `home` states
(PREREG amendment 2), `home-dark`, `search-param`, `search-escape`, `features`, `hash-switch` and `unknown-page`. It passes all four
checks, so a "caught" below is the defect, not the build.

## Hosted run 51274193744 (with the scrolled states)

PREREG amendment 2 added `home-scroll-1` to `home-scroll-3` (the default page scrolled to 850, 1700 and 2550) before this run;
`missing-value`, `mixin-order-swapped`, `inject-no-default` and the control capture them as well as `home`. The first eight rows
are the pre-registration's (the deep watcher replaced, PREREG amendment 1); the last three are more slips of the same kind.

| Id | Defect | Where | Expected finding | Result | Why missed |
|---|---|---|---|---|---|
| props-destructured | `const { item: firstItem } = props` and the message watcher watches `() => firstItem` | src/components/Message.vue | the default page's message stays on `hash-switch` | caught | |
| missing-value | `serverError === false` on the ref instead of `serverError.value` (always false) | src/components/services/Ping.vue | Ping loses its latency (`home-scroll-1`, amendment 2) | caught | Structure and both pixel checks. Before the scrolled states it was missed: Ping is below the first screen. |
| watch-not-immediate | the message watcher without `immediate` | src/components/Message.vue | no message on `home` | caught | |
| provide-copied-value | `App` provides `() => darkAtSetup`, the value of `isDark` copied once at setup (`null`), instead of a getter | src/App.vue | light logos on the dark `features` page | caught | |
| mixin-order-swapped | PiHole's own `created` code runs before `start()`, the mixin's `created`: its first request goes to `undefined/api.php` | src/components/services/PiHole.vue | a failed request on `home`; now also the Pi-hole card (`home-scroll-2`) | caught | All four checks; before the scrolled states the console check only. |
| expose-missing | `ConnectivityChecker` without `defineExpose`, so `checker.value?.checkOffline()` does nothing | src/components/ConnectivityChecker.vue | none on the flow's states | missed | `App` calls it only when loading the configuration throws. The capture's static server answers the missing `assets/nope.yml` with `index.html`, so `unknown-page` never fails and the call never happens. |
| inject-no-default | `inject("isDark")` without its default | src/composables/useTheme.js | none | missed | `App` always provides `isDark`, so the default is never used (and the missing-injection warning never fires). The scrolled states do not change that. |
| emit-renamed | the dark mode toggle emits `update` instead of `updated` | src/components/DarkMode.vue | the page stays light on `home-dark` | caught | |
| scheduler-new-key | the card unregisters from the update scheduler with a new key object, so the registration stays | src/composables/useService.js | none on screen | missed | Under the frozen clock the scheduler never ticks, so the leftover registration of an unmounted card never runs. |
| template-ref-renamed | `useTemplateRef("searchInput")` while the template keeps `ref="search"` | src/components/SearchInput.vue | `?search=` is not read, a `TypeError` in `mounted` | caught | |
| onhashchange-missing | `window.onhashchange` never set | src/App.vue | `hash-switch` stays on the default page | caught | |

**8 of 11 caught, 6 of the pre-registration's 8**, as amendment 2 expected. The verdicts are per row over its states; the run keeps
no per-state report, so the state that fails is inferred: the two defects change only the Ping and the Pi-hole card, which on desktop
are inside `home-scroll-1` (Ping at y 1213) and `home-scroll-2` (Pi-hole at y 1742) only, and `home` alone did not fail structure for
either in run 51210280324. The three misses are code the flow never runs (an error path the static server never takes, a missing
provider, a ticking clock), not differences below the fold.

| | run 51210280324 (first screen only) | run 51274193744 (with the scrolled states) |
|---|---|---|
| caught | 7 of 11 | **8 of 11** |
| of the pre-registration's 8 | 5 | **6** |
| caught by structure or pixel (not the console only) | 6 | **8** |
| control | pass | pass |

How it ran: the hosted workflow "Web seeded defects (hosted)", run 51274193744, `example=packs/vue-options-to-composition/examples/homer`,
ref `more-states/vue`, 23 December 2026 (UTC), GitHub-hosted ubuntu with its Google Chrome, desktop 1280 x 900, the command
`RWA=dist/src/cli.js mutants.sh <workdir>`. All verdicts: [results/mutants.tsv](results/mutants.tsv).

## Earlier: hosted run 51210280324

Run 51210280324 (ref `vue-comp-port-homer`, before the scrolled states) caught 7 of 11 with the same rows, except `missing-value`
(missed: Ping is below the first screen) and `mixin-order-swapped` (console check only). An earlier run of the same defects,
51205391269, gave the same caught and missed rows; three of its structure verdicts read "error" because `rwa web compare --json`
piped to the verdict script arrived cut at 64 KiB, so `mutants.sh` now reads each report from `--out` files.

## Re-run on `main` after the judge changes of 23 December

The judge changed on 23 December 2026 in four ways that touch a planted-defect table: a defect counts as caught only through
failures beyond the control run (#999, new label "already failing in control"), link names come from the image's `alt` (#971), a
form field's current value is compared (#972), and heading levels are compared (#991). All 11 defects were run again with the
judge of `main` (`c1abf4e4`), the same port and the same defects: hosted run
[51330518290](https://github.com/farisbasha/rewrite-anything/actions/runs/51330518290) (23 December 2026, UTC).

**Unchanged: 8 of 11 caught (6 of the pre-registration's 8), 3 missed, 0 already failing in control, 0 errors.** The control
passes all four checks, so the control-relative rule of #999 changes nothing here, and every verdict row equals run 51274193744's
(the committed [results/mutants.tsv](results/mutants.tsv) has the same rows). The three misses (`expose-missing`,
`inject-no-default`, `scheduler-new-key`) are still code the flow never runs.
