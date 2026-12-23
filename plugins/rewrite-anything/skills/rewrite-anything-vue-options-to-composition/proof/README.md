# Proof

One application, Homer (a start page for a home server, Vue 3.5 in the Options API), pre-registered in [PREREG.md](PREREG.md)
before the port was written. The pack's status comes from the proof ledger (`rwa ledger show vue-options-to-composition`), written
only by the hosted run on `main`; nothing on this page is that run.

## Hosted preview (pull request branch, not the ledger)

GitHub-hosted ubuntu (image 20261214.36.1), Google Chrome 159.0.8154.58, node 22.24.0, Vue 3.5.47, Vite 8.4.2, judge and port at the
branch. A preview never writes the ledger. The whole port was written first and compared once, as the pre-registration requires.

| Run | Port | Result |
|---|---|---|
| 51205385687 | as first written | **26 of 26** (structure, replica at the noise floor, console), noise floor 0 px, no retry |
| 51274187703 | unchanged; flow with the three scrolled `home` states (PREREG amendment 2), branch `more-states/vue` | **32 of 32**, noise floor 0 px (original against itself), no retry |

[results/preview-51205385687.proof-report.v0.json](results/preview-51205385687.proof-report.v0.json) is its report.

## Ledger run from `main`

Showcase run: [web-proof.yml run 51217934014](https://github.com/farisbasha/rewrite-anything/actions/runs/51217934014), dispatched on
`main` (judge and port at `06e4be7f9542`, port tree `40ada54af7`, 23 December 2026): **pass, 26 of 26** (structure, replica and
console), noise floor measured (original against itself), no waivers, attested. The report is
[results/ledger-51217934014.proof-report.v0.json](results/ledger-51217934014.proof-report.v0.json), the ledger entry's `report.json`
byte for byte (sha256 485c4b2e…).

| | phone 384 x 762 | desktop 1280 x 900 |
|---|---|---|
| states passing structure, replica and console | 13 of 13 | 13 of 13 |
| worst pixel difference | 0 px | 0 px |
| noise floor (original against itself) | 0 px | 0 px |

What the 26 cover is smaller than the page: the structure and replica checks compare the first screen of each state (the element
tree stops at the bottom of the viewport, `contentBottom`, and the screenshot is the viewport). On `home` that is about 16 of the
68 cards at 1280 x 900 and 3 at 384 x 762; the rest of the cards are seen only by the console check, which covers the whole page.
The flow had no scrolled state then, so that pass says nothing about how the cards below the first screen look.

Since PREREG amendment 2 the flow has three: `home` scrolled to 850, 1700 and 2550. Judged cards on `home`, counted from the card
titles in the element trees of the captures:

| | desktop 1280 x 900 (page 3480 px) | phone 384 x 762 (page 6907 px) |
|---|---|---|
| first screen only (ledger run 51217934014) | 16 of 68 | 3 of 68 |
| with the scrolled states (branch run 51274187703) | **68 of 68** | **28 of 68** |

One flow serves both viewports and a `scroll` past the end of the page fails the state, so the offsets stop at the shorter desktop
page; 40 cards of the phone page stay not compared. Branch run 51274187703 passed all 32 results; it is not the ledger, and the
ledger report above still has 26 results until the next ledger run from `main`.

Before the port was captured, Homer's own unit tests at the pin ran on the port's build checkout (PORT-LOG 18): the App, component
and utils files pass; its cards file passes for all 68 cards once it reads `serverError` from the composable instead of
`card.vm.serverError`, which a `<script setup>` card exposes only when it uses it itself.

## Planted defects

[DEFECTS.md](DEFECTS.md).

## Not covered

- The connectivity checker going offline and back, and the "get started" page shown without a configuration file.
- The phone menu button, the theme chooser's menu, copying to the clipboard, opening a service with Enter.
- Smart cards refreshing on their timers (frozen clock), the service worker and offline cache of the progressive web app.
- The system dark setting, hover and focus styles, other browsers, the real services behind the smart cards.
- Scrolling, except `home` at the three offsets above: 40 of the 68 cards on the phone, and every other page below its first screen.
- TypeScript types, Vuex or Pinia, Vue Router and filters: the application has none of them.
- Everything below the first screen of a state, except console errors (see above).
- The error path of `buildDashboard`: the capture's static server answers `assets/nope.yml` with the application's `index.html`
  (its fallback for a missing file), so `unknown-page` shows the default page on both sides and `checkOffline()` is never called
  through the template ref.
- `inject` defaults: `App` always provides `config` and `isDark`, so no card ever uses its default.
