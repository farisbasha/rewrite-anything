# Pre-registration: ember-to-react

Written 19 December 2026, **before any line of the port exists**. The original was built and captured on GitHub-hosted runners
(scout runs on a branch that is never merged, with a placeholder in the port's slot: 50426163750, 50428648387, and the run of the
final flow and build script, 50430322226) and locally on macOS from the built folder of run 50428648387, to choose the states and
to check that each one is reached; nothing was ported.

Why this pair: Ember.js runs many large front ends written since 2012, and its building blocks have no one-to-one React
counterpart. A route is a class with `model`, `beforeModel`, `afterModel` and `redirect` hooks that the router runs before anything
renders, nested in a route tree with dynamic segments and query parameters bound to a controller; services are singletons injected
by name; Ember Data is a store with models, an adapter that builds request addresses and a serializer that normalises JSON:API
documents (ids, relationships, `meta`); templates are Handlebars with helpers (`eq`, `array`, `fn`, `concat`, custom ones) and
components (classic `.hbs` + `.js` pairs and Glimmer components with tracked state); addons bring their own components
(`ember-power-select`, `ember-styleguide`, `ember-cli-showdown`). React renders from state with function components and hooks,
routes come from a router library with loaders, and data comes from `fetch`.

## Application

- Repository: https://github.com/ember-learn/ember-api-docs
- Commit: e750dd04e0eea7641010a38b5ec0977447206228 (11 March 2026, the last commit before the templates moved from `.hbs` to `.gjs`)
- Licence: MIT, `LICENSE` at that commit ("The MIT License (MIT) Copyright (c) 2016 Ember Learning Team and contributors");
  `package.json` repeats `"license": "MIT"`.
- What it is and who uses it: the Ember API documentation viewer, deployed at https://api.emberjs.com by the Ember Learning team
  (about 75 stars, 130 forks; every Ember developer reads it). Ember 6.7 with classic `.hbs` templates and `.js` component
  classes, Ember Data 4.12 (`@ember-data/adapter/json-api`, `@ember-data/serializer/json-api`, models with `attr`, `belongsTo`,
  `hasMany`), Embroider 3 with webpack, `ember-power-select` 8, `ember-styleguide` 11 (header, sidebar, footer), `ember-cli-showdown`
  with `ember-showdown-shiki` (Markdown and highlighted code), `ember-concurrency`, prember and FastBoot, pnpm.
- Size: 12 routes with model hooks or redirects (`index`, `project`, `project-version` with `index`, `classes.class`,
  `modules.module`, `namespaces.namespace`, `functions.function`, `class`, `module`, `ember-cli`, `not-found`) plus the `error`
  and `loading` templates; 6 models, 1 adapter, 1 serializer, 9 services, 6 custom helpers, 14 components; 25 states compared on two
  viewports (50 results).
- Candidates you looked at and why you did not use them:
  - gothinkster/ember-realworld (176 stars, the RealWorld Conduit in Ember 3.24 with Ember Data, sign-in and forms): no licence
    file at any commit (`commits?path=LICENSE` is empty; only `package.json` says MIT), so it may not be copied.
  - ember-learn/super-rentals (the official tutorial, 174 stars) and ember-learn/ember-help-wanted: no licence file.
  - emberobserver/client (123 stars, Ember Data with custom adapters): no licence file.
  - code-corps/code-corps-ember (MIT, 120 stars): Ember 2.x era with its own JSON:API backend of many endpoints; not maintained
    since 2020, the build needs an old Node toolchain.
  - travis-ci/travis-web, TryGhost/Admin, ilios/frontend (MIT): real and large, but each needs its whole backend API mocked (hundreds
    of endpoints, sign-in); kept as second-application candidates.
  - tastejs/todomvc `examples/emberjs` (the entry in `packs/wanted.yaml`): no Ember Data adapter or serializer, no route model
    hooks worth the name, three filter states.
  - ember-learn/ember-api-docs at its newest commit (3f3aba0c, `.gjs` templates, `@warp-drive/legacy`): the same application;
    the `.hbs` pin is closer to the Ember code people migrate from.

| Part of Ember | Where in the original |
|---|---|
| Router map with nested routes, dynamic segments (`/:project/:project_version/classes/:class`), a catch-all (`/*`), `history` location | `app/router.js`, `config/environment.js` |
| Route `model` hooks that call the store and wait (`await this.store.findRecord`), `paramsFor` of a parent route, `modelFor` | `routes/project-version.js`, `routes/project-version/classes/class.js`, `modules/module.js`, `namespaces/namespace.js`, `functions/function.js`, `project-version/index.js` |
| `redirect` hooks and `router.transitionTo` (index to `ember/release`, a project to its release, the version index or the Ember Data overview, old `.html` addresses through the RFC 176 mappings) | `routes/index.js`, `routes/project.js`, `routes/project-version.js`, `routes/class.js`, `routes/module.js` |
| Errors thrown from a hook with a status, rendered by the `error` template; a model that is `{ isError: true }` and a retry as another model type | `routes/project-version/classes/class.js`, `templates/error.hbs` |
| Route inheritance (module and namespace routes extend the class route; the namespace route renders the class template) | `routes/project-version/modules/module.js`, `routes/project-version/namespaces/namespace.js` |
| Controllers with computed getters, actions and a query parameter mapped to a getter/setter pair (`show` to four filter flags) | `controllers/project-version.js`, `controllers/project-version/classes/class.js`, `modules/module.js` |
| Ember Data: models with `attr`, `belongsTo`, `hasMany` (async), `hasMany(...).ids()`, `belongsTo(...).id()`, model getters | `models/*.js` |
| A JSONAPIAdapter that overrides `findRecord` to build the address from a revision map, and `shouldReloadRecord` | `adapters/application.js` |
| A JSONAPISerializer that lower-cases ids, rewrites relationship ids and copies `meta` into a service | `serializers/application.js` |
| Services with tracked state shared by routes, controllers and components (`filter-data`, `meta-store`, `project`, `legacy-module-mappings`) | `services/*.js` |
| Custom helpers (`eq`, `github-link`, `is-latest`, `version-lt`, `better-get`, `function-heading-id`) and addon helpers (`not-eq`, `and`, `or`, `not`, `gt`, `join`, `map-by`, `array`, `concat`, `fn`, `svg-jar`, `page-title`) | `helpers/*.js`, templates |
| Classic components (`.hbs` + `.js`) with yielded blocks and `hash`, template-only components | `components/api-index*.{hbs,js}`, `class-field-description`, `methods`, `properties`, `events`, `table-of-*`, landing pages |
| Addon components: `EsHeader`, `EsSidebar`, `EsFooter` (styleguide), `PowerSelect` with a search field (keyboard), `MarkdownToHtml` with Shiki highlighting | `templates/application.hbs`, `templates/project-version.hbs` |
| `LinkTo` with `@route`, `@model(s)`, `@current-when` (active class) | templates |
| **Not exercised** | Ember Data writes (`save`, `createRecord`), forms, sign-in, `ember-concurrency` beyond the search, the Algolia search results, FastBoot and prember output, query-param `refreshModel`, engines |

## Proof kind and setup

- Kind: web (card `harness/contrib/pack-web.md`), folder [examples/api-docs](../examples/api-docs/).
- Data: the adapter reads JSON:API documents from the page's own origin (`/rev-index/<id>.json`, `/json-docs/<project>/<version>/<type>/<id>.json`);
  upstream the build copies an unpinned clone of ember-learn/ember-api-docs-data into the built folder. That repository has no licence
  file, so this proof uses **its own data** in the same format: [data/make.mjs](../examples/api-docs/data/make.mjs) writes 71 files
  (projects `ember` 6.7.0 and 6.6.0 and `ember-data` 4.12.0; 14 classes (13 in 6.6, without `RouterService`), 2 namespaces and 15 packages per Ember version, short invented
  descriptions with Markdown and JavaScript and Handlebars code blocks). Both build scripts copy the same
  files into their built folder. No mock API runs.
- Build: [build-original.sh](../examples/api-docs/build-original.sh) checks out the pin, installs from its pnpm lockfile without install
  scripts and runs `ember build --environment=production`. **One line of the checkout changes**: prember's address list
  (`urls: premberUrls()` in `ember-cli-build.js`) becomes `[]`. Upstream the production build prerenders every address with FastBoot,
  which fetches the documents from `config.APP.domain`, the live https://api.emberjs.com (the first scout run did exactly that); with
  the empty list the build reads nothing from the network and every address is served the client application, which is what a
  visitor's browser shows after the prerendered HTML is replaced on boot.
- Clock: frozen at the default, 2 March 2026 (the footer's copyright year comes from it). The capture does not block the
  network: on the runner the original may load the Google Fonts stylesheet its `index.html` links (Source Sans Pro, a family no rule
  of its CSS uses) and the Google Analytics script of `ember-metrics`; neither draws anything the proof compares. The page's fonts
  are the Inter files of `ember-styleguide`, served from the built folder. Algolia is reached only when someone types into the search
  field, which the flow does not.
- Headless Chrome of the runner image, phone 384 x 762 (`galaxy-a22-5g`) and desktop 1280 x 900, light, `pageChecks.console` on.
- On the phone the sidebar (table of contents, version select) is closed behind a floating button. Flow states that use the sidebar
  start with one click on `.es-sidebar-toggle, .es-sidebar-content > .table-of-contents > li:nth-child(2)`: on the phone that is the
  button (the heading is hidden), on the desktop the button is hidden and the click lands on the plain "Projects" heading, which has no
  handler. The version select (`ember-power-select`) opens on `mousedown`, which the capture's click does not send, so the flow opens it
  with Enter on its trigger, types into its search field and chooses with Enter, as a keyboard user does.

## What will be compared

[examples/api-docs/flow.json](../examples/api-docs/flow.json), 25 states, 50 results. Every state starts from a fresh page load.

| Id | Request or state | How it is reached | Why it matters |
|---|---|---|---|
| home | home | `/` | index route `redirect`: `findRecord('project', 'ember')`, then `ember/release`; `release` resolved to the newest version (6.7), the landing page, the sidebar (projects, version select, packages and classes from `hasMany(...).ids()`, `@ember/object/computed` left out) |
| version-index | version-index | `/ember/6.6` | an older version: the version select shows 6.6, the table of contents of 6.6 |
| class | class | `/ember/6.7/classes/Component` | class route model hook, extends/uses/defined in/module/since, `github-link` and `is-latest` (edit pencil), the RFC 176 import example, Markdown with highlighted code, methods, properties and events filtered by the default `show=inherited`, sorted by name, the "On this page" index |
| class-show-all | class-show-all | `?show=inherited,protected,private,deprecated` | the query parameter setter: protected, private and deprecated members and their labels |
| class-toggle-private | class-toggle-private | Route, the Private checkbox | an action that flips a service flag; members and the index update |
| class-toggle-inherited | class-toggle-inherited | Route, the Inherited checkbox off | only the class's own members (the default filter removed) |
| class-private-empty | class-private-empty | `/ember/6.7/classes/Registry` | a private class with no members: the access label, no member sections, an empty "On this page" |
| class-templates-helpers | class-templates-helpers | `/ember/6.7/classes/Ember.Templates.helpers` | a name with dots in the address, Handlebars code blocks (the Glimmer grammar of `ember-showdown-shiki`), no import example |
| module | module | `/ember/6.7/modules/@ember%2Fobject` | module route (extends the class route), description, submodules, classes from `publicclasses` and namespaces |
| module-functions | module-functions | `/ember/6.7/modules/@glimmer%2Ftracking` | `staticfunctions` under headings (`function-heading-id`, `better-get`), links to function pages |
| module-private-toggle | module-private-toggle | the same, sidebar toggle | `allstaticfunctions` when private items are shown (one more function), the table of contents with private entries |
| namespace | namespace | `/ember/6.7/namespaces/Instrumentation` | the namespace route rendering the class template, a method with parameters and a return value |
| function | function | `/ember/6.7/functions/@glimmer%2Ftracking/tracked` | function route (class lookup by module name), the field description, the import example of a function |
| sidebar-private | sidebar-private | `/ember/6.7`, sidebar toggle | private packages, classes and the namespaces section switch in the table of contents |
| version-select-open | version-select-open | Service, Enter on the version select | the open select: search field, the versions newest first (grouped by minor), the current one highlighted |
| version-switch | version-switch | Service, choose 6.6 | `findEndingRoute`: the same address with the version replaced, the 6.6 text of Service |
| version-switch-missing | version-switch-missing | RouterService, choose 6.6 | a model that fails after a transition on the same route: the error template's version message and the link to the 6.6 index |
| class-not-found | class-not-found | `/ember/6.7/classes/NoSuchClass` | class, then namespace, both fail on a first load: the generic 404 of the error template |
| not-found | not-found | `/no/such/page/here` | the catch-all route: the not-found page with the stinky-fish image |
| ember-data | ember-data | `/ember-data/release` | another project: the `project-version` redirect to the `ember-data-overview` package, its own title |
| ember-cli | ember-cli | `/ember-cli` | a route without data: the Ember CLI page and its sidebar |
| legacy-class | legacy-class | `/classes/Ember.Service.html` | an old address: the `class` route maps `Ember.Service` through `ember-rfc176-data` and redirects to `ember/release/classes/Service` |
| landing-link | landing-link | `/ember/release`, the "Route" link | a `LinkTo` with one model under the current version |
| toc-link | toc-link | Component, the Service link of the sidebar | a transition between two models of the same route (the page, the active link, the import example change) |
| project-link | project-link | `/ember/6.7`, the EmberData link | the project route's redirect chain to the Ember Data overview; the active project link |

Noise measured while preparing this file (hosted run 50430322226, GitHub-hosted ubuntu, the original built and captured in both
slots, so the judge compared the original with itself): **0 px in all 50 results**, both comparators pass 50 of 50, every state captured.
Captures opened before writing this file: the phone captures of the 18 states captured in run 50426163750 (each shows what the
table says: the 404 pages their messages, the toggles changed member lists) and local macOS captures, from the build of run
50428648387, of the version select (open at both sizes, 6.7 and 6.6 listed) and of version-switch-missing (the version message and
the 6.6 index link). The sidebar states and the desktop captures of the final run were not all opened (a slow network on the day);
they were captured with every state reached (no "not captured" line in run 50430322226).

## Pass criteria

- Every state at both viewports (50 results) passes structure at the default same-browser tolerances, replica at the original's own
  noise floor (0 px if it stays clean) and the console check; no waiver, no ignore rule, no hand-typed tolerance; a state that is not
  captured fails.
- The port: React 19 function components with hooks, React Router 7 with a data router (`createBrowserRouter`, one route object per
  Ember route, `loader` functions for the model hooks, `redirect` for the redirect hooks, `errorElement` for the error template, the
  same addresses), a data layer written for the port (`fetch` of the same files, normalisation of the JSON:API documents as the
  serializer does it: lower-case ids, relationship ids, `meta` into the revision map; an identity cache instead of the Ember Data
  store), services as React context or module state with hooks, computed getters as plain functions or `useMemo`, helpers as
  functions, the templates as JSX, Vite and TypeScript. No Ember, Ember Data, Glimmer or Handlebars code in the port. The original's
  stylesheets are used unchanged (the `ember-styleguide`, `ember-basic-dropdown`, `ember-power-select`, `ember-showdown-shiki` and
  application CSS as the original's build emits them). The same Markdown and highlighting libraries at the original's locked versions
  (`showdown` 2.1.0, `shiki` 1.10.1, `@shikijs/transformers` 1.10.1, the Glimmer grammar of `ember-showdown-shiki` 1.2.1): another
  converter writes other HTML. The fonts come from `inter-ui` 3.15.0, whose files are byte-identical to the ones `ember-styleguide`
  ships. If an audit flags a dependency of the port, the fix is made in the port in its own pull request and its result is reported;
  the original stays pinned.
- At least twelve planted defects, written now (below), each caught or missed with a reason, plus an unchanged control copy that must
  pass; run on a GitHub-hosted runner (`web-mutants.yml`) and cited by run id.
- The proof that counts is the hosted run on `main`. The application passes with 50 of 50; otherwise it is recorded as failed.

Planted defects, fixed before the port (each goes into a fresh copy of the finished port, one at a time):

| Id | Defect | State expected to show it |
|---|---|---|
| release-oldest | `release` resolves to the oldest version instead of the newest (`getLastVersion` sorted the wrong way) | home |
| computed-in-toc | the table of contents no longer leaves out `@ember/object/computed` | home |
| private-classes-shown | the table of contents shows private classes and packages without the toggle | home |
| members-unsorted | members keep the document's order instead of being sorted by name | class |
| inherited-not-default | the default filter (`show` empty) leaves out inherited members | class |
| show-param-ignored | the `show` query parameter is not read: protected, private and deprecated stay hidden | class-show-all |
| since-dropped | the "Since" attribute of a class is not rendered | class |
| markdown-as-text | descriptions are rendered as Markdown source text, not as HTML | class |
| code-not-highlighted | code blocks are converted without the Shiki extension (plain `pre`) | class-templates-helpers |
| import-example-missing | the RFC 176 mapping lookup always answers "no mapping": no import example | class |
| access-label-dropped | the access label next to a private class name is not rendered | class-private-empty |
| submodules-dropped | a package page leaves out its submodules | module |
| all-functions-always | a package page lists `allstaticfunctions` without the private toggle | module-functions |
| version-switch-index | choosing another version always goes to that version's index | version-switch |
| missing-version-generic | a class missing in the chosen version shows the generic 404 instead of the version message | version-switch-missing |
| overview-redirect-dropped | the Ember Data release shows the landing page instead of redirecting to the overview package | ember-data |
| legacy-mapping-ignored | an old `.html` class address goes to the release index instead of the mapped class | legacy-class |
| catch-all-home | an unknown address shows the landing page instead of the not-found page | not-found |
| github-tag-suffix | the GitHub links of Ember 6 drop the `-ember-source` suffix of the tag | class (expected to be missed: link targets are not compared) |

Rules for the port: written from this pack's files, the application's source at the pin, the Ember, Ember Data and React Router
documentation, the source of the addons at the original's locked versions, and the DOM the built original renders. No coordinate,
size, colour or text value is taken from the original's captures or from a judge's output: CSS comes from the original's
stylesheets, markup from its templates and its addons' templates. The whole port is written before anything is compared; the
numbers of the first complete run are kept as they are. Every place where the pack was wrong or silent is logged in `PORT-LOG.md`.
No change to a comparator, a tolerance, the flow, the data or this state list after the port starts, except as a dated amendment
below.

## Not compared

Hover and focus styles, scrolling and the scroll-to-top button, the header's navigation dropdowns (Docs, Releases, Community, About:
their toggles are not clicked), the search field's results (they come from Algolia, which the offline capture cannot reach; the
field itself is compared), the address hash and scrolling to an anchor (`url-hash-polyfill`), the document title and `<head>`
meta tags (`page-title`, `head-data`), Google Analytics page views (`ember-metrics`), FastBoot and prember output (turned off, see
"Proof kind and setup"), link targets (`href` values, for example the GitHub source links: the structure check compares texts and
controls, not addresses), the address bar after a transition (read by hand in `page.json`, not judged), the live data of
api.emberjs.com and other versions than the three of the data, Ember Data writes, other browsers, dark mode.

## Amendments

<!-- Empty until the port starts. Each change after that: date, what changed, why. Never change a criterion to fit a result. -->
