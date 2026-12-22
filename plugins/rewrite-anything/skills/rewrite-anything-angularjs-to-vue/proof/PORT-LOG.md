# Port log: angularjs-to-vue

Written while the port is written, not after. Each time the original surprises, the pack is silent or wrong, or a proof run finds a
difference, one entry. Card `harness/contrib/pack/3-port.md`.

## What I read

- This repository: `harness/contrib/pack.md` and its step cards, `harness/contrib/pack-web.md`, `docs/web-proofs.md`,
  `packs/angularjs-to-angular/` (its PREREG, rig, mock API, flow, `mutants.sh` and mappings), `packs/angularjs-to-react/mappings/`,
  `packs/angular-to-vue/` (its PREREG, PORT-LOG and mappings: the Vue 3 side measured on another Conduit).
- The original at `08755ca5`: every file under `src/js/` (configs with their `resolve`s, controllers, templates, services, the
  interceptor, the directive, the components), `src/index.html`, `package.json`, `gulpfile.js`, `LICENSE`.
- Upstream: the Vue compiler options (`whitespace`), the Vue Router navigation-guard and history-mode guides, the Vue 3 filters
  migration page, Pinia's core concepts, the marked v8.0.0 release notes (`sanitize` removed), angular.js 1.5.11 `input.js` and
  `a.js`, the ui-router 0.4 wiki on `resolve`.

## Log

- 1. Before the port, the 26-state flow was run against the original on a hosted runner, with the `angularjs-to-angular` port
  standing in as the port (branch `angularjs-vue/precheck`, never merged; web-proof.yml run 50736830816). Both captures of the
  original match in all 52 results (0 px at both viewports), no console message. Every state shows what PREREG.md says and ends
  at the expected address: `settings-signed-out`, `editor-signed-out`, `login-signed-in` and both unknown routes at `/#/`,
  `follow-signed-out` and `favorite-signed-out` at `/#/register`, `reload-signed-in` at `/?reload=1#/settings` with the form
  prefilled, `editor-edit-own` at `/#/editor/sample-article` with the article's fields and the tags foo and bar. On
  `editor-edit-own` the New Article link is drawn active although the address has a slug: `ui-sref-active` of ui-router 0.4 matches
  the state. Rule `routing.12`, defect `new-article-active-exact`.
- 2. Before the port, reading the original: Vue's default `whitespace: 'condense'` removes a whitespace-only text node with a newline
  between two elements; AngularJS keeps it, and on the article page it is the space between the Follow and Favorite buttons. Rule
  `check.01`, defect `buttons-whitespace-dropped`.
- 3. Before the port, reading the original: the abstract `app` state resolves `User.verifyAuth()` before any child state, and
  `ensureAuthIs` sends a visitor who fails it to the home page (not to sign-in). A port that enters the route before the stored token
  is checked would send a signed-in visitor who reloads `/#/settings` home. Rules `routing.03` to `routing.05`, state
  `reload-signed-in`.
- 4. Before the port, reading the original: the tabs and tags are `<a href="" ng-click>`; AngularJS's `a` directive cancels the click
  on an empty `href`. In Vue nothing does, and the browser follows `href=""`, the page's address without its hash. Rule `forms.08`,
  defect `click-not-prevented`.

- 5. While porting (PORT-NOTES 1): `whitespace: 'preserve'` is not enough. `@vue/compiler-core` 3.5.48 `condenseWhitespace`
  (`compiler-core.cjs.prod.js:2875-2900`) drops a whitespace-only text node that is the first or last child of its parent and
  turns the others into one space in `preserve` mode too; AngularJS puts the template string in the DOM as it is. The port keeps
  each such run with a Vite pre-transform (`vite/ng-whitespace.js`). Rule `check.01` amended.
- 6. While porting (PORT-NOTES 6): ui-router 0.4.3 `transitionTo` starts every resolve of the entered states at once, the abstract
  `app` state's `verifyAuth` included, and `verifyAuth` keeps no promise, so a full load of `/#/settings` with a token sends
  `GET /user` twice. The port follows the original with one global `beforeEach` that plays `transitionTo`. Rule `http.06` was wrong
  for this original (it said one shared request); amended.
- 7. While porting (PORT-NOTES 7, found by the porter's own smoke run of the port, not by the judge): `$state.go` to the state
  already shown still writes its URL (`state.js:1038-1055`). In `login-signed-in` the address must return from `#/login` to `#/`;
  Vue Router answered "duplicated" and left `#/login`. `go()` pushes with `force: true`. Rule `routing.13` amended.
- 8. While porting (PORT-NOTES 8): ui-router 0.4.3 URLs are strict and case-sensitive (`urlMatcherFactory.js:592`); `/#/editor/`
  matches with an empty slug and `/#/editor` goes home. Rule `routing.08` (`:slug?`, non-strict) was wrong; amended.
- 9. While porting (PORT-NOTES 4): `ui-sref-active` removes a static `active` class when its state is not included
  (`stateDirectives.js:382-399`); profile.html's "My Articles" has `class="nav-link active"`. Rule `routing.12` amended.
- 10. While porting (PORT-NOTES 16): marked 18 has no `sanitize`. The port escapes raw HTML with 0.3.19's `escape()`, turns block
  HTML into an escaped paragraph as 0.3.19's lexer did, and writes 0.3.19's heading ids and code markup. The porter ran marked
  0.3.19 and the port's function on 49 inputs (every fixture body of the mock API and 28 edge cases): 42 identical; the 7 that
  differ are list, emphasis and autolink edge cases outside the flow's data, all escaped. Rule `http.05` holds.
- 11. While porting (PORT-NOTES 9): the original logs the resolved profile (`profile.controller.js:8`, `console.log`) when someone
  is signed in. Kept, since the console is compared.

- 12. First complete run, web-proof.yml 50846478597 on `feeaeaa2` (the port before any fix): **50 of 52 pass**. Structure,
  pixel (budget 0 px, the original's noise floor) and console pass in 25 of 26 states at both viewports; `home-page-2` fails at
  both (desktop-1280: structure 76/81 matched, pixel 8,938 px; galaxy-a22-5g: structure 37/40, pixel 3,054 px), with page 1's
  list where page 2's should be. Cause, found by running the judge's capture of that one state locally with the mock's requests
  logged: no `offset=10` request is made. The pagination's `<a class="page-link" href="">` had a Vue `@click.prevent` and its
  `<li>` the `changePage` handler; Vue 3.5 runtime-dom (`runtime-dom.esm-bundler.js:832-873`) stamps the event with `Date.now()`
  at the first Vue handler and skips an ancestor's handler attached at that same time or later. Under the proof's frozen clock
  every `Date.now()` is equal, so the `<li>` handler never ran. Fix from the original: AngularJS cancels the empty-`href` click
  with the `a` directive's own native listener (`htmlAnchorDirective`, angular.js 1.5.11), so the port does the same
  (`src/lib/emptyHref.js`, `v-empty-href` on the pagination link). Only the pagination nests an empty-`href` link in an element
  with a click handler (checked: every `ng-click` of the original's templates). Rule `forms.08` amended.

- 13. Second hosted run, web-proof.yml 50851402518 on `1e672b63` (entry 12's fix): **52 of 52 pass**, 0 px, no waiver. After the
  rebase on main (`d118abaa`, no change to the pack) the run 50980673668 again passed 52 of 52; that report is committed.
- 14. Planted defects, web-mutants.yml 50980590911 on `d118abaa`: control passes, 23 of 27 caught. `buttons-whitespace-dropped` was
  pre-registered as caught and is missed. Reading the original: `components/buttons/follow-btn.html` ends with `</button>` and a
  newline, so `<follow-btn>` holds its own trailing whitespace node, which the port keeps (`vite/ng-whitespace.js`); that node draws
  the gap between the two buttons whether or not the text between `<follow-btn>` and `<favorite-btn>` is there. The row stays a miss.

## Turned into rules

- routing.12: from entry 1
- check.01: from entry 2
- routing.03: from entry 3
- routing.04: from entry 3
- forms.08: from entry 4
- check.01: amended from entry 5
- http.06: amended from entry 6
- routing.13: amended from entry 7
- routing.08: amended from entry 8
- routing.12: amended from entry 9
- forms.08: amended from entry 12
- check.01: amended from entry 14

## Not turned into rules

- Entry 10: rule `http.05` already says what to do; the entry records how the port meets it.
- Entry 11: a fact of this original, not of AngularJS.
- Entry 13: a result, no new behaviour to port.
