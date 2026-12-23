# Pre-registration: vue-options-to-composition

Written 23 December 2026, **before any line of the Composition API port exists**. Nothing was captured for this file: the states
below come from reading the original's source and its own demo configuration at the pinned commit.

## Application

- Repository: https://github.com/bastienwirtz/homer
- Commit: d63fb61a15cd9b779bb53023138147ee187fc59f (tag v26.12.3)
- Licence: Apache-2.0, `LICENSE` at that commit
- What it is and who uses it: Homer, a static start page for a home server: a YAML file lists services, grouped in cards, with
  search, a dark mode, two layouts, pages selected by the URL hash and "smart cards" that read the APIs of the services they link
  to. About 11 800 stars on GitHub, a Docker image people run on their own servers. Vue 3.5 single-file components, written
  entirely in the Options API: `data`, `computed`, `watch` (with `deep` and `immediate`), `provide` and `inject`, two mixins
  (`mixins/service.js` is used by all 69 smart cards), `this.$refs` to a child component's method (`App.vue` calls
  `this.$refs.checker.checkOffline()`), `emits`, a custom component option (`autoUpdate`, read through `this.$options`),
  instance fields that are not reactive (`this.endpoint`, `this._keyListener`) and an update scheduler that is handed `this`.
- Size: 20 components and mixins plus 69 smart-card components, 3 configuration pages (`#` default, `#features`, `#minimal`), 13
  states compared at 2 viewports (26 results).
- Candidates you looked at and why you did not use them:
  the original of `vue2-to-vue3` (zmts/beauty-vuejs-boilerplate, MIT): Vue 2.6, so a port would also be a Vue 2 to 3 upgrade,
  two pairs in one proof; its Vue 3 port in that pack is already `<script setup>`.
  The original of `vue-to-react` (mutoe/vue3-realworld-example-app, MIT): already Composition API.
  The classic examples of vuejs/core (`packages/vue/examples/classic/`, MIT): Options API, but pages without a build that mount
  in-DOM templates from a global script, so a `<script setup>` port would also add single-file components and a build; they have
  no mixin, no `provide`/`inject`, no `$refs` to a child and no `emits`.
  Repository searches for Vue 3 Options API applications (`gh search repos "options api" vue3`): only tutorials and exercises
  below ten stars.

## Proof kind and setup

- Kind: web (card `harness/contrib/pack-web.md`)
- Setup: the original is built with its own lockfile and package manager (`pnpm install --frozen-lockfile`, `pnpm build`), at
  the pin. Its data is the repository's own offline demo (`dummy-data/`, which upstream's `pnpm demo` serves): `demo.yml`,
  `demo-features.yml` and `demo-minimal.yml` are copied to `assets/config.yml`, `assets/features.yml` and `assets/minimal.yml` of
  the built folder (the names upstream's demo mode answers for them), and `dummy-data/` is copied next to them, so every smart
  card reads its sample from the same origin. No file of the checkout is edited.
- The built folder is served as files by the capture's static server, not by upstream's `dummy-data/resolve.js`: a card whose
  sample needs a request body or an XML-RPC method name may show its error badge. That is the same on both sides and is compared
  as it is.
- Clock: frozen (the default), `now` 2026-03-02T09:00:00Z. Smart cards that refresh on a timer do not tick under it.
- Headless Chrome on GitHub-hosted ubuntu (no local capture on this pair: the machine that writes it has no browser budget),
  phone 384 x 762 and desktop 1280 x 900, `prefers-color-scheme: light`.
- Target: the same application with every component and both mixins in `<script setup>` (mixins become composables), same Vue,
  Vite, Bulma and package versions, same templates and styles. JavaScript stays JavaScript (types are not part of this proof).

## What will be compared

[examples/homer/flow.json](../examples/homer/flow.json), 13 states, 26 results.

| Id | Request or state | How it is reached | Why it matters |
|---|---|---|---|
| home | the default page | start `/`, 0 scripted steps | every smart card on its sample (mixin `created`, `fetchData`, badges), the remote message mapped from JSON, columns layout, auto theme (light) |
| home-dark | dark theme by the toggle | start `/`, 2 clicks on the dark mode toggle | `DarkMode` cycles auto, light, dark; `emits('updated')` reaches `App`; `provide` passes `isDark` to the cards |
| home-list | list layout by the toggle | start `/`, 1 click on the layout toggle | `SettingToggle` emits the new value, the groups switch to the vertical layout |
| search-param | search from the address | start `/?search=sonarr`, 0 scripted steps | `SearchInput` reads `?search` in `mounted` through `$refs`, `App` filters the groups and adds the search header |
| search-keys | search typed key by key | start `/`, keys `rr` into `#search` | the `input` event re-emitted lower case, filtering on name, subtitle, tag and keywords |
| search-empty | search without a match | start `/?search=zzzz`, 0 scripted steps | empty result: only the search header, no group |
| search-escape | search cancelled | start `/?search=sonarr`, press Escape | the document key listener kept on the instance (`this._keyListener`), `search-cancel`, every group back |
| features | the features page | start `/#features`, 0 scripted steps | `externalConfig` chain, dark default, list layout, a static message, an extra stylesheet, tags, quick links, logos per theme, Ping, FreshRSS, Healthchecks, Traefik, NetAlertX, copy and theme cards |
| features-keyword | search by keyword | start `/?search=reddit#features`, 0 scripted steps | a match on `keywords` only (the Bookmark card) |
| features-light | features page switched to auto | start `/#features`, 1 click on the dark mode toggle | the `defaultValue` from the page config, then the toggle back to auto (light here) |
| minimal | the minimal page | start `/#minimal`, 0 scripted steps | no header, no navbar, no footer, the neon theme with custom colours (`DynamicTheme`) |
| hash-switch | page change without a load | start `/`, goto `/#minimal` | `window.onhashchange` rebuilds the dashboard; the message watcher (`immediate`) and the cards are rebuilt for the new page |
| unknown-page | a page that does not exist | start `/#nope`, 0 scripted steps | `assets/nope.yml` is missing: the error path of `buildDashboard`, whatever the original shows for it |

## Pass criteria

- Every state at both viewports (26 results) passes structure at the default same-browser tolerances, replica at the original's own
  noise floor and the console check (`pageChecks.console`); no waiver, no ignore rule, no hand-typed tolerance; a state that is not
  captured fails.
- Noise: measured by the hosted run itself (the original captured twice). A non-zero floor is reported, not tuned away.
- At least eight planted defects, most of them behaviour, each caught or missed with a reason, plus an unchanged control copy that
  must pass, scored by a hosted web-mutants run: a `reactive` value destructured so it stops updating, a missing `.value` in a
  script, a watcher without `immediate`, a watcher without `deep`, a mixin hook order swapped, a child method not exposed with
  `defineExpose`, an `inject` without its default, an emit renamed.
- The proof that counts is the hosted run on `main`. The application passes with 26 of 26; otherwise it is recorded as failed.

Rules for the port: written from this pack's files and the application's source. The whole port is written before anything is
compared; the numbers of the first complete hosted preview are kept as they are. Every place where the pack was wrong or silent is
logged in `PORT-LOG.md`. No change to a comparator, a tolerance, the flow, the demo data or this state list after the port starts,
except as a dated amendment below.

## Not compared

The connectivity checker going offline and back (the capture has no network switch), the "get started" page shown when
`assets/config.yml` is missing (the built folder always has one), the phone menu button (it exists only below 1024 px wide),
smart cards refreshing on their timers (the clock is frozen), copying to the clipboard, opening a service with Enter, the theme
chooser's menu, the `prefers-color-scheme: dark` system setting, the progressive web app's service worker and offline cache,
hover and focus styles, scrolling, other browsers, the real services behind the smart cards, TypeScript types, Vuex or Pinia (the
application has no store) and filters (Vue 3 has none).

## Amendments

<!-- Empty until the port starts. Each change after that: date, what changed, why. Never change a criterion to fit a result. -->

1. 23 December 2026, while writing the port, before anything was built or compared: the planted defect "a watcher without `deep`"
   cannot be planted, because the original has no `deep: true` watcher at the pin (`grep -rn deep src` finds none; the description
   above was wrong to say "`watch` (with `deep` and `immediate`)"). It is replaced by `provide-copied-value`: the getter `App`
   provides for `isDark` turned into a value copied once at setup (`inject.01`), so the cards stop following the theme. The other
   seven stay as listed. The "mixin hook order swapped" defect goes into PiHole, the one card with its own `created`.
2. 23 December 2026, after the ledger run (51217934014, 26 of 26) and the first planted-defect run (51210280324), before any flow
   change: the structure and replica checks compare one screen, so `home` judged 16 of the 68 cards on desktop (page 3480 px high,
   viewport 900) and 3 on the phone (6907 px, viewport 762). Three scrolled states are added, each `home` with one `scroll`
   action, so 16 states x 2 viewports = 32 results. One flow serves both viewports and `scroll` fails a state when the page stops
   short, so the offsets fit the shorter desktop page (largest offset 2580):

   | Id | How it is reached | What it adds |
   |---|---|---|
   | home-scroll-1 | start `/`, scroll to 850 | desktop 850-1750: Ping (`serverError`, latency) and the cards below the first screen |
   | home-scroll-2 | start `/`, scroll to 1700 | desktop 1700-2600: Pi-hole (its own `created` after the mixin's) and the next cards |
   | home-scroll-3 | start `/`, scroll to 2550 | desktop 2550-3450: the last groups down to the footer |

   With them desktop judges all 68 cards; the phone judges 28 of 68 (its page is 6907 px; the same offsets reach to 3312). The
   remaining 40 phone cards stay not compared. "Scrolling" leaves the not-compared list only for these three offsets of `home`.
   Planted defects: `missing-value`, `mixin-order-swapped` and `inject-no-default` also capture the three states, and so does the
   control. Expected: `missing-value` is caught on `home-scroll-1` (Ping without its latency); `mixin-order-swapped` stays caught
   (console) and should now also fail structure or replica on `home-scroll-2`; `expose-missing`, `inject-no-default` and
   `scheduler-new-key` stay missed (paths the flow never runs, not below the fold). Best case 8 of 11, 6 of the pre-registration's 8.
   The pass criteria are unchanged and apply to all 32 results.
