# Pre-registration: angularjs-to-vue

Written 21 December 2026, **before any line of the port exists**. Nothing of the Vue port is written yet. The original, its build,
its lockfile, the offline API and the first 19 states of the flow are the ones the `angularjs-to-angular` proof already runs on hosted
runners (same commit, same files); seven states are added for the resolves, the guards, the event bus and the active links that
this original has and the earlier flows did not reach.

Why this pair: AngularJS (1.x) has been out of support since January 2022 and still runs many old front ends. Vue templates are the
closest relative of AngularJS templates (`v-if`, `v-for`, `v-model`, `:class` are the same ideas as `ng-if`, `ng-repeat`,
`ng-model`, `ng-class`), so the templates move with small changes. What needs a new home: controllers with `controllerAs` become
`<script setup>` components, services become Pinia stores or plain modules, ui-router states with `resolve` become Vue Router routes
with awaited guards, `$scope.$emit` / `$broadcast` become events and watched props, the digest becomes Vue's reactivity, filters
become functions, and `$http` with its interceptor becomes one fetch wrapper.

## Application

- Repository: https://github.com/gothinkster/angularjs-realworld-example-app
- Commit: 08755ca543e13cb26bc7086d0596ad58567a6f78
- Licence: MIT, `LICENSE` at that commit (copyright 2022 Thinkster)
- What it is and who uses it: the AngularJS (1.x) implementation of the RealWorld "Conduit" application, the one AngularJS
  implementation the RealWorld project lists (458 stars and 405 forks on GitHub, read with the GitHub API on 21 December 2026); a
  blogging site with sign-in, feeds, tags, profiles, an article editor and comments.
- Size: 65 files, about 2,100 lines of JavaScript and templates; 8 routes (home, article, profile with 2 child states, sign-in,
  sign-up, settings, editor with an optional slug); 26 states compared at 2 viewports (52 results).
- Candidates looked at (GitHub API, 21 December 2026), and why not:
  - `angular/angular-phonecat` (MIT, 3,090 stars, archived): AngularJS's own tutorial application. It has two screens (list and
    detail) and its data are static JSON files; it uses `ngRoute`, `ngResource`, a custom filter and `ngAnimate`, which Conduit does
    not. It is the first candidate for a **second** application of this pack, because it exercises what Conduit does not.
  - `angular/angular-seed` (MIT, 13,049 stars, archived): an empty project skeleton, no screens to compare.
  - `tastejs/todomvc` (its AngularJS example, MIT; the repository has no single licence file GitHub can read): one screen.
  - `angular-fullstack/generator-angular-fullstack` (archived, no licence GitHub can read): a code generator, not an application.
  Conduit has the most real screens of the candidates, a deterministic offline API that two proofs already ran on hosted runners,
  and it is the sample `packs/wanted.yaml` names. The same original is used by `angularjs-to-react` and `angularjs-to-angular`; this
  proof compares a third target against it, so the three ports can be read side by side.

What the original uses (AngularJS 1.5.11, ES2015 classes, built by its own `gulp build`):

| Part of AngularJS | Here |
|---|---|
| `.component()` with `bindings` (`=`, `&`), `transclude` + `<ng-transclude>` | 11 components |
| controllers (`controllerAs: '$ctrl'`) instantiated by ui-router with resolved values injected | home, article, profile, profile articles, auth, settings, editor |
| services (`.service()`, ES2015 classes) | `User`, `JWT`, `Profile`, `Articles`, `Comments`, `Tags` |
| ui-router 0.4 | abstract `app` state whose `resolve` (`User.verifyAuth()`) loads the user from a stored token before any child state; `ensureAuthIs(true/false)` resolves that send to `app.home`; the editor's `resolve` that loads an article by slug; the profile's abstract state with a `resolve`, child states, `/@:username` (a parameter inside a segment), `ui-sref`, `ui-sref-active`, `$state.go`, `otherwise('/')`, page titles on `$stateChangeSuccess` |
| `$http`, interceptor, `$q` | token header, 401 handler (token removed, page reloaded), deferreds in the services |
| directive, `$scope.$watch`, `$scope.$emit` / `$broadcast` | `show-authed` (attribute directive, `link`, `$watch` on the user, inline `display`); pagination emits `setPageTo`; the home page broadcasts `setListTo` to the list |
| forms | `ng-model` (with its trimming), `ng-submit`, `ng-disabled` on a fieldset, `ng-keyup` with `$event.keyCode`, `<a href="" ng-click>` |
| filters | the built-in `date` (`longDate`, `yyyy`) and `lowercase` |
| `$sce` | `trustAsHtml` on the markdown body (`marked` 0.3.19 with `sanitize: true`) |
| **Not exercised** | one-way `<` bindings, `ng-if`, `ng-controller` with `$scope`, custom filters, factories, `ngRoute`, `$compile`, `$timeout`, `$interval`, a modal, `ngAnimate` |

How the original is built and served (the files of `examples/conduit/` are the `angularjs-to-angular` rig, unchanged except the
first comment line of the mock, the proof id in `web-proof.json` and the seven states added to the flow, below):

- `build-original.sh` clones the pinned commit and runs the application's own `gulp build` (gulp 3 on node 10.24.1, fetched from
  nodejs.org and checked against its sha256; dependencies from the committed `package-lock.original.json`, installed with install
  scripts off). `angular` is 1.5.11 in that lockfile, inside the app's own range `^1.5.0-rc.2` (the reason is written in the script).
- Two lines of the checkout are replaced, nothing else: the API address points at the offline mock, and the dead stylesheet host
  (`//demo.productionready.io/main.css`, 404) points at the web archive's copy in `assets/main.css` (sha256 checked by the script).
- `mock-api/server.mjs`: the offline Conduit API, deterministic, with the RealWorld API's 422 answers for a wrong password and blank
  fields, a different list per page, the feed and every write only with the token.

## Proof kind and setup

- Kind: web (card `harness/contrib/pack-web.md`), `rwa web capture` and `rwa web compare` through the hosted workflow `web-proof.yml`.
- Setup: the original and the port are built as static folders and captured in the Chrome of the GitHub-hosted ubuntu runner, the
  same browser for both sides, at the two viewports of the other Conduit proofs: `galaxy-a22-5g` (phone, 384 x 762, touch) and
  `desktop-1280` (1280 x 900), light mode. Frozen clock at the default (2 March 2026) and seeded random numbers; the token is kept in
  `localStorage`, so no cookie expires. Every state starts from a fresh page load and an empty `localStorage`; signed-in states sign
  in through the form first. The port keeps the hash addresses of the original (`/#/login`, `/#/@plumrx`, `/#/editor/`), because
  the `start` and `goto` addresses of the flow are the original's.
- Target: Vue 3.5 (`<script setup>`, Composition API), Vue Router 5 with hash history, Pinia 4 for the signed-in user, Vite 8.
  The markdown body through `marked` at its newest major, rendered so that its HTML matches what `marked` 0.3.19 with
  `sanitize: true` gives for the article body (0.3.19 has published advisories; the port says how it matches). No AngularJS package
  in the port.
- What the port is written from: a fresh agent that has not seen any capture writes it from the original's source files at the pin,
  this pack's rules and the Vue, Vue Router and Pinia documentation. It may read the **rules** (the `mappings/` files) of
  `angularjs-to-react`, `angularjs-to-angular` and `angular-to-vue`, which record what the same original puts in the page and what
  Vue's compiler does. It does **not** read the source of any other port of this original (React, Angular), the Vue Conduit of
  mutoe, any capture, screenshot or element tree, or any proof report or run log; it may run the original locally only to read its
  DOM in a browser's developer tools, not the judge's output. Captures are opened only by the lane after the first complete run.
- Noise: the hosted run measures the original against its second capture in the same job. Before this file was committed the
  flow was run once against the original on a hosted runner, with the `angularjs-to-angular` port standing in as the port (branch
  `angularjs-vue/precheck`, never merged; the run is named in PORT-LOG entry 1), to check that every state shows what the table
  below says and that two captures of the original match.

## What will be compared

[examples/conduit/flow.json](../examples/conduit/flow.json): 26 states, 52 results. The first 19 are the states of the
`angularjs-to-angular` flow, unchanged; the seven marked *new* reach the resolves and redirects of ui-router, the event bus with a
signed-in user, the editor's slug and a full reload with a stored token.

| Id | State | How it is reached | Why it matters |
|---|---|---|---|
| home | home | page load | global feed from the list component, tags, signed-out banner (`show-authed`), `appName \| lowercase` |
| home-tag | home-tag | tap on a popular tag | `$broadcast('setListTo')` from an `<a href="">`: tag tab added, tag feed fetched |
| home-page-2 | home-page-2 | tap on page link 2 | `$emit('setPageTo')`: page 2 fetched (offset 10), link 2 active |
| unknown-route | unknown-route | load of `/#/no-such-page` | `otherwise('/')` lands on the home page |
| unknown-route-deep | unknown-route-deep | load of `/#/no/such/page` | the catch-all route on its own |
| article | article | deep link | `resolve` of the article, markdown body (`$sce`), `longDate`, tags, comments, signed-out comment prompt, the whitespace between the Follow and Favorite buttons |
| follow-signed-out *(new)* | follow-signed-out | Follow tapped on the article page, signed out | the follow button's `$state.go('app.register')` |
| profile | profile | deep link | `/@:username`, abstract state with a `resolve`, its first child state |
| profile-favorites | profile-favorites | deep link | the second child state, its own list |
| favorite-signed-out | favorite-signed-out | heart on the first preview, signed out | the button sends the visitor to the sign-up page (`$state.go`) |
| login | login | page load | auth controller, sign-in face, `ensureAuthIs(false)` resolve, the hidden error list |
| register | register | page load | the same controller, sign-up face |
| login-invalid | login-invalid | form filled with a wrong password and submitted | the API's 422: the error list, typed values kept |
| register-invalid | register-invalid | only the e-mail typed, submitted | one error line per blank field, in the API's order (`ng-repeat` over an object) |
| settings-signed-out *(new)* | settings-signed-out | load of `/#/settings` | `ensureAuthIs(true)` sends a signed-out visitor to the home page |
| editor-signed-out *(new)* | editor-signed-out | load of `/#/editor/` | the same resolve on the editor |
| home-signed-in | home-signed-in | sign-in form | the interceptor's token header, the Your Feed tab active (the list starts as `feed`), signed-in navigation |
| global-feed-signed-in *(new)* | global-feed-signed-in | sign in, Global Feed | `$broadcast('setListTo')` from the feed to the global list, Your Feed no longer active |
| login-signed-in *(new)* | login-signed-in | sign in, then the address `/#/login` | `ensureAuthIs(false)` sends a signed-in visitor to the home page |
| reload-signed-in *(new)* | reload-signed-in | sign in, then a full page load of `/?reload=1#/settings` | the abstract `app` state's `resolve` (`verifyAuth`) loads the user from the stored token before `ensureAuthIs(true)` of settings runs |
| profile-favorites-signed-in | profile-favorites-signed-in | sign in, own name in the navigation, favourites tab | own profile: Edit Profile Settings instead of Follow |
| settings-filled | settings-filled | sign in, Settings, bio and password typed | form prefilled from the user, then edited; Settings active in the navigation |
| editor-filled | editor-filled | sign in, New Article, three fields typed, two tags typed and added with Enter | `ng-keyup` on Enter adds a tag pill and empties the field |
| editor-invalid | editor-invalid | sign in, New Article, title typed, Publish | the API's errors for the blank fields, the title kept |
| editor-edit-own *(new)* | editor-edit-own | sign in, own article, Edit Article | the editor's `resolve` loads the article by slug; the form and the tag pills prefilled; `ui-sref-active` of New Article with a slug in the address |
| article-signed-in-comment | article-signed-in-comment | sign in, article, comment typed and posted | own article actions (Edit, Delete); the new comment on top, the box emptied |

## Pass criteria

A state passes only if **all** of these pass, with no waiver, no ignore rule and no hand-typed tolerance:

1. structure, at the default same-browser tolerances;
2. replica, pixel budget = the noise floor of the original measured in the same run (0 px if it stays clean);
3. console (`pageChecks.console`): no uncaught exception and no console error that the original does not have;
4. a state that is not captured fails.

- Every state at both viewports (52 results) passes; otherwise the application is recorded as failed (NO-GO), with the failing
  states named.
- The proof that counts is the hosted run of `web-proof.yml` from `main` after the port is merged; it writes the ledger entry.
- The whole port is written before anything is compared, so the **first** complete run (a hosted run of `web-proof.yml` on the
  port's branch) measures what the rules alone achieve. Its numbers are kept as they are. A fix after it is allowed, logged in
  `proof/PORT-LOG.md` with the finding it fixed, and it comes from the original's source, never from a value read off a capture.
  No change to a comparator, a tolerance, the flow, the mock or this state list after the port starts; a necessary one is reported
  under "Amendments" with its reason.
- Planted defects, written now and run after the port is final, one at a time in a copy of the port, through the same judge
  (`web-mutants.yml`: structure, default pixel and strict pixel), with an unchanged copy of the port as the control. Each row is
  reported as caught or missed with the reason; a missed row stays in the table. These 27 (a defect is described by what it does,
  so `mutants.sh` plants it in whatever form the port takes):

| Id | Defect | Area | State | Expected |
|---|---|---|---|---|
| text-changed | "Global Feed" reads "Global Feeds" | template | home | caught: text differs |
| element-missing | "Read more..." removed from each preview | template | home | caught: element missing |
| outline-class-swapped | the heart button gets `btn-outline-secondary` instead of `btn-outline-primary` | `ng-class` | home | caught: colour differs |
| lowercase-dropped | the brand drawn as `appName` without the `lowercase` filter | filters | home | caught: "Conduit" instead of "conduit" |
| nbsp-removed | the `&nbsp;` between the icon and "New Article" removed | whitespace | home-signed-in | caught: the label touches the icon |
| buttons-whitespace-dropped | the whitespace-only text between `<follow-btn>` and `<favorite-btn>` dropped (Vue's default `whitespace: 'condense'` removes such a node when it holds a newline) | whitespace | article | caught: the two buttons touch |
| errors-sorted | the error list iterates the keys sorted instead of in the API's order | `ng-repeat` over an object | register-invalid | caught: lines swapped |
| enter-adds-no-tag | Enter in the tag field adds no tag | events | editor-filled | caught: no tag pills |
| page-offset-wrong | page 2 asks for offset 20 instead of 10 | `$emit` | home-page-2 | caught: another list |
| login-errors-dropped | the 422 of the sign-in request not shown | `$http`, forms | login-invalid | caught: error list missing |
| favorite-no-redirect | a heart tapped while signed out stays on the home page | `$state.go` | favorite-signed-out | caught: home instead of sign-up |
| follow-no-redirect | Follow tapped while signed out stays on the article | `$state.go` | follow-signed-out | caught: article instead of sign-up |
| token-header-missing | the fetch wrapper sends no `Authorization` header | interceptor | home-signed-in | caught: the feed answers 401, the token is removed, the visitor is signed out |
| list-ignores-new-config | the list reads its configuration once and does not follow a new one (`$broadcast('setListTo')` not ported) | event bus | global-feed-signed-in | caught: Your Feed stays active and the feed stays |
| click-not-prevented | the `<a href="">` tabs and tags do not cancel the browser's navigation (AngularJS's `a` directive did) | events | home-tag | caught: the page is loaded again, no tag tab |
| settings-guard-missing | `/settings` without the `ensureAuthIs(true)` check | resolves | settings-signed-out | caught: an empty settings form instead of the home page |
| reverse-guard-missing | `/login` without the `ensureAuthIs(false)` check | resolves | login-signed-in | caught: the sign-in form instead of the home page |
| app-resolve-not-awaited | the route entered before the stored token is checked (the abstract state's `verifyAuth` not awaited) | resolves | reload-signed-in | caught: the check sees no user and sends to the home page |
| editor-slug-ignored | the editor with a slug starts empty (its article `resolve` dropped) | resolves | editor-edit-own | caught: empty form, no tag pills |
| new-article-active-exact | the New Article link active only on the exact address `/#/editor/` | `ui-sref-active` | editor-edit-own | caught: New Article not drawn active (ui-router 0.4 `ui-sref-active` matches the state, not the slug; the precheck capture of the original shows it active, PORT-LOG entry 1) |
| otherwise-missing | the catch-all route removed | routing | unknown-route-deep | caught: an empty page instead of home |
| date-format-default | the `longDate` filter replaced by the browser's default date format | filters | article | caught: "11/1/2020" instead of "November 1, 2020" |
| comment-box-kept | the comment box keeps the posted text | forms | article-signed-in-comment | caught by the pixel checks (the structure check does not read a textarea's value) |
| own-profile-missed | own profile shows Follow instead of Edit Profile Settings | `ng-show` / `ng-hide` | profile-favorites-signed-in | caught: button differs |
| hidden-node-removed | the hidden error list removed with `v-if` instead of hidden with the `ng-hide` class | `ng-show` | login | missed expected: nothing on screen changes |
| resolve-to-mounted | the article fetched after the page is drawn (`onMounted`) instead of before the route is entered | resolves | article | missed expected: the settled screen is the same; only the first frames differ |
| markdown-unsanitised | the article body rendered with `v-html` without escaping raw HTML (`sanitize: true` dropped) | `$sce`, security | article | missed expected: the fixture body holds no raw HTML; only a review or a unit test sees it |

## Not compared

Scrolling below the first viewport, hover and focus styles, animations, the screens between a navigation and its settled page (the
digest's and the router's timing), deleting an article or a comment, following and favouriting while signed in, saving settings,
publishing a valid article, sign-out, the 401 reload of an expired token outside defect `token-header-missing`, the page title,
the real API, other browsers, server rendering (both are browser applications), AngularJS versions other than 1.5.11 and Vue
versions other than 3.5.

## Amendments
