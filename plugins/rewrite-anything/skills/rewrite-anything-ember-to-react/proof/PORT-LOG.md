# Port log: ember-to-react

Written while porting, not after. Each time the original surprised me, the pack was silent or wrong, or a proof run found a
difference, one entry. Entries that will happen again become rules (card `harness/contrib/pack/3-port.md`).

## What I read

- This repository: `LANE-RULES` of the project, `harness/contrib/pack.md` and its step cards, `harness/contrib/pack-web.md`,
  `docs/web-proofs.md`, `docs/packs/STYLE.md`, `packs/backbone-to-react`, `packs/angularjs-to-react`, `packs/jquery-to-react`.
- The original at e750dd04: `app/router.js`, every file of `app/routes`, `app/controllers`, `app/templates`, `app/components`,
  `app/helpers`, `app/services`, `app/models`, `app/adapters`, `app/serializers`, `app/utils`, `config/environment.js`,
  `ember-cli-build.js`, `prember-urls.js`, `lib/api-docs-data`, `package.json`, `pnpm-lock.yaml` (versions).
- Addons at the locked versions (npm tarballs): `ember-styleguide` 11.3.1 (header, navbar link, sidebar, footer, icon, constants,
  styles), `ember-power-select` 8.12.1, `ember-basic-dropdown` 8.11.0, `ember-cli-showdown` 9.0.1 (`markdown-to-html`),
  `ember-showdown-shiki` 1.2.1 (initializer, grammar, CSS), `prember` 2.1.0 (`lib/config.js`), `inter-ui` 3.15.0 (fonts).
- The data format: `rev-index/ember.json`, `rev-index/ember-6.7.0.json` and one class document of ember-learn/ember-api-docs-data,
  read to learn the format only (no file copied).

## Log

<!-- One line each: what happened, the evidence (a file, a finding, a run), what you did. -->

- 1. Before the port: the first hosted build of the original (run 50426163750) logged "Documentation item not found" while
  building: prember prerenders every address with FastBoot, and FastBoot's adapter fetches from `config.APP.domain`, the live
  https://api.emberjs.com. Turned prerendering off with one changed line (`urls: []`), written in PREREG; no network in the build since.
  Rule: `pre-port.04`.
- 2. Before the port: on the phone the sidebar is behind a floating button (run 50426163750: six states "nothing to click"). The flow
  opens it with one selector that hits the button on the phone and a plain heading on the desktop. Rule: `pre-port.06`.
- 3. Before the port: the version select (`ember-power-select`) did not open on the capture's click (it listens to `mousedown`);
  Enter on its trigger, typed search text and Enter work as for a keyboard user (local capture of run 50428648387's build). Rule:
  `pre-port.06`, `addon.03`.

## Turned into rules

- pre-port.04: from entry 1
- pre-port.06: from entries 2 and 3
- addon.03: from entry 3

## Not turned into rules

- None yet.
