# Planted defects

Each defect went into a fresh copy of the port, one at a time; the copy was built with the proof's own `build-port.sh`, the states it
touches were captured with the proof's own flow steps, then judged against the Options API original captured twice on the same
runner. "Caught" = at least one of the proof's checks fails a state: structure, default pixel, strict pixel at the noise floor, or
the console check (`pageChecks.console`). The four verdicts of every row are in [results/mutants.tsv](results/mutants.tsv). Runner:
[examples/homer/mutants.sh](../examples/homer/mutants.sh).

A control row comes first: the port unchanged, built and judged the same way, over `home`, `home-dark`, `search-param`,
`search-escape`, `features`, `hash-switch` and `unknown-page`. It passes all four checks, so a "caught" below is the defect, not the
build.

## Hosted run 51210280324

The first eight are the pre-registration's (the deep watcher replaced, PREREG amendment 1); the last three are more slips of the
same kind.

| Id | Defect | Where | Expected finding | Result | Why missed |
|---|---|---|---|---|---|
| props-destructured | `const { item: firstItem } = props` and the message watcher watches `() => firstItem` | src/components/Message.vue | the default page's message stays on `hash-switch` | caught | |
| missing-value | `serverError === false` on the ref instead of `serverError.value` (always false) | src/components/services/Ping.vue | Ping loses its latency on `home` | missed | Ping is below the first screen at both viewports, and the structure and replica checks compare the first screen only; no console error. |
| watch-not-immediate | the message watcher without `immediate` | src/components/Message.vue | no message on `home` | caught | |
| provide-copied-value | `App` provides `() => darkAtSetup`, the value of `isDark` copied once at setup (`null`), instead of a getter | src/App.vue | light logos on the dark `features` page | caught | |
| mixin-order-swapped | PiHole's own `created` code runs before `start()`, the mixin's `created`: its first request goes to `undefined/api.php` | src/components/services/PiHole.vue | a failed request on `home` | caught | Caught by the console check only: PiHole is below the first screen. |
| expose-missing | `ConnectivityChecker` without `defineExpose`, so `checker.value?.checkOffline()` does nothing | src/components/ConnectivityChecker.vue | none on the flow's states | missed | `App` calls it only when loading the configuration throws. The capture's static server answers the missing `assets/nope.yml` with `index.html`, so `unknown-page` never fails and the call never happens. |
| inject-no-default | `inject("isDark")` without its default | src/composables/useTheme.js | none | missed | `App` always provides `isDark`, so the default is never used (and the missing-injection warning never fires). |
| emit-renamed | the dark mode toggle emits `update` instead of `updated` | src/components/DarkMode.vue | the page stays light on `home-dark` | caught | |
| scheduler-new-key | the card unregisters from the update scheduler with a new key object, so the registration stays | src/composables/useService.js | none on screen | missed | Under the frozen clock the scheduler never ticks, so the leftover registration of an unmounted card never runs. |
| template-ref-renamed | `useTemplateRef("searchInput")` while the template keeps `ref="search"` | src/components/SearchInput.vue | `?search=` is not read, a `TypeError` in `mounted` | caught | |
| onhashchange-missing | `window.onhashchange` never set | src/App.vue | `hash-switch` stays on the default page | caught | |

7 of 11 caught, 5 of the pre-registration's 8. All 7 are behaviour: a watcher, an emit, a `provide`, a hook order, a template ref and
a hash listener; one (`mixin-order-swapped`) only through the console check. The four misses: two are below the first screen or on
a path the static server never takes, two are code that only runs with a missing provider or a ticking clock.

How it ran: the hosted workflow "Web seeded defects (hosted)", run 51210280324, `example=packs/vue-options-to-composition/examples/homer`,
ref `vue-comp-port-homer`, 23 December 2026 (UTC), GitHub-hosted ubuntu with its Google Chrome, desktop 1280 x 900, the command
`RWA=dist/src/cli.js mutants.sh <workdir>`. An earlier run of the same defects, 51205391269, gave the same caught and missed rows;
three of its structure verdicts read "error" because `rwa web compare --json` piped to the verdict script arrived cut at 64 KiB, so
`mutants.sh` now reads each report from `--out` files.
