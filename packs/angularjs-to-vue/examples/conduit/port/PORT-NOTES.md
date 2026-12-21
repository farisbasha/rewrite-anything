# PORT-NOTES

Vue 3 port of the AngularJS 1.5.11 Conduit (gothinkster/angularjs-realworld-example-app @ 08755ca5). A previous porter
had started `conduit/port` (infrastructure, services, store, router, layout, components, home, auth, settings, editor);
every one of those files was audited against the original and kept, fixed or completed as listed in "Audit of the
inherited files". Missing pieces were written: `src/main.js`, the article page (`src/article/*`), the profile pages
(`src/profile/*`), `src/lib/pageTitle.js`.

Original paths below are relative to `original/src/js/`; library line numbers are from the npm packages
angular@1.5.11 (`angular.js`), angular-ui-router@0.4.3 (`src/*.js`), marked@0.3.19 (`lib/marked.js`),
@vue/compiler-core@3.5.48 and vue-router@5.7.6, the versions the original's lockfile and the port's lockfile pin.

## Build, audit and smoke test

- Build: `npm ci && VITE_API_HOST=http://127.0.0.1:18095 npm run build` -> `dist/index.html`, `dist/main.css`
  (byte copy of `conduit/assets/main.css`, sha256 checked by `scripts/copy-assets.mjs`), `dist/assets/index-*.js`.
  Vite prints "main.css doesn't exist at build time, it will remain unchanged to be resolved at runtime": expected, the
  file is a public asset next to `index.html`, as the original's `main.css` link expects.
- `npm audit` (21 Dec 2026, lockfile as committed: vue 3.5.48, vue-router 5.7.6, pinia 4.1.1, marked 18.4.2,
  vite 8.4.4, @vitejs/plugin-vue 6.1.2): **found 0 vulnerabilities**. `npm ci` also reported 0 vulnerabilities.
- Smoke test (no screenshots): the mock API (`node conduit/mock-api/server.mjs 18095`), `dist/` served by
  `python3 -m http.server`, headless Chrome (`--headless=new`, fresh profile under `.chrome-tmp/`) driven over CDP
  through the 26 states of `flow.json` at 1280x900 and 384x762 (mobile emulation), each in a fresh browser context.
  Every state ended at the address and screen the flow's note describes, at both sizes: home, tag and page-2 lists on
  `#/`; both unknown addresses on `#/`; article (escaped markdown body with `<h1 id="article-body">`, tags, 2 comments,
  signed-out prompt); Follow and heart signed out -> `#/register`; profile and its favourites (tab active, 10
  previews, 100 pages); sign-in/up pages; the 422 error lists in API order with the typed values kept; settings and
  editor signed out -> `#/`; signed in: Your Feed active, Global Feed after the tap, `#/login` -> `#/`, a full load of
  `?reload=1#/settings` prefilled, own favourites with "Edit Profile Settings", settings edited, editor with two tags
  added by Enter, editor errors with the title kept, Edit Article prefilled with `foo`/`bar` and "New Article" active,
  the posted comment first with its trash icon and the box emptied. The
  console held only: `favicon.ico` 404 (the static server has none, same for the original), the browser's 422 resource
  errors for the refused forms (the original makes the same requests), Chrome's verbose "Input elements should have
  autocomplete attributes" (same inputs as the original), and one `console.log(Object)` on the signed-in profile
  (the original's own `console.log`, note 9).

## Where the original surprised me, the rules were silent or wrong, or I decided

1. **`whitespace: 'preserve'` is not enough (rule check.01 incomplete).** `@vue/compiler-core` 3.5.48
   `condenseWhitespace` (dist/compiler-core.cjs.prod.js:2875-2900) still removes a whitespace-only text node that is the
   first or last child of its parent, and rewrites every other whitespace-only node to one space, in `preserve` mode
   too (`if (!prev || !next || shouldCondense && ...) nodes[i] = null; else node.content = " "`). AngularJS inserts the
   template string as it is (templatecache string -> `$element.html()`), so `<a ...>\n  {{ x }}\n</a>`, the
   `\n    ` inside `<ng-transclude>` and the newline after `</button>` inside `<favorite-btn>` are all kept. The
   inherited `vite/ng-whitespace.js` (a `pre` transform) rewrites each whitespace run that stands alone between two
   nodes into an interpolation of the same string, which the parser keeps; checked in the built DOM (e.g.
   `<ng-transclude>\n    <favorite-btn ...>`). Constraint: no `>` or `}}` followed by whitespace and `<`/`{{` inside
   an attribute value (scanned: none). Every template keeps the original file's trailing newline.
2. **Host elements are drawn by each SFC** (rule comp.01/check.04): `<app-header>`, `<app-footer>`, `<list-errors>`,
   `<follow-btn>`, `<favorite-btn>`, `<article-meta>`, `<article-preview>`, `<article-list>`, `<list-pagination>`,
   `<article-actions>`, `<comment>` and `<ng-transclude>` are in `isCustomElement` (vite.config.js). The routed views
   are drawn inside `<div ui-view>` (app-view.html:3, profile.html:56, index.html:12) preceded by the `uiView`
   comment ui-view leaves (`transclude: 'element'`). Not reproduced: AngularJS's debug classes (`ng-scope`,
   `ng-isolate-scope`, `ng-binding`, `ng-pristine`/`ng-valid`/`ng-empty` on inputs) and the binding attributes left on
   host elements (`article="$ctrl.article"`, `ng-repeat=...`); `main.css` has no selector on them
   (`grep -o "ng-[a-z-]*" main.css` finds only `padding-*`/`margin-*` words), and the rules list only the transclusion
   span as visible. Vue leaves `class=""` on an element whose bound classes are all false, and empty text anchors around
   `v-for` fragments; neither draws anything.
3. **Transcluded text spans** (rule comp.08): angular.js:8619-8628 wraps every top-level text node matching `/\S+/` of
   transcluded content in a `<span>` (class `ng-scope`). Written by hand in the parents: article-preview.html:6 (the
   count) and article-actions.html:19 (`{{...}} Article ` is wrapped; the following `<span class="counter">` and the
   trailing whitespace are not). angular.js:31534-31541: `ngTransclude` appends any clone with `length`, whitespace
   included, so the whitespace around `<favorite-btn>` stays inside `<ng-transclude>`.
4. **ui-sref-active removes a static `active` class** (profile.html:37-39 has `class="nav-link active"` plus
   `ui-sref-active="active"`). angular-ui-router stateDirectives.js:382-399: `update()` calls
   `removeClass($element, 'active')` when `$state.includes` fails, which removes the static class too. So on
   `/#/@x/favorites` "My Articles" is not active; the port computes the class from the state only. `$state.includes`
   (rule routing.12) also explains "New Article" active on `/#/editor/<slug>` and the header profile link compared
   with its own `username` param (`Type.equals` is `==`).
5. **ui-sref hrefs are computed at link time with `inherit: true`** (stateDirectives.js `update()`; state.js
   `$state.href`, `inheritParams`). A parameterless `ui-sref` is never recomputed, and inherits the params of the
   state current when the header was linked: after a full load of `/#/editor/<slug>` the header's "New Article" href
   is `#/editor/<slug>`. `src/router/state.js` `stateHref` reproduces it (inherit, lossy, `valToString` + 
   `encodeURIComponent`, `null` -> empty segment: urlMatcherFactory.js:338-383, 598); the header computes these hrefs
   once in setup, the parameterised ones follow their params, as the `$watch` on `paramExpr` does.
6. **Resolves of a transition run concurrently, the abstract `app` state's included** (rule http.06 is wrong for this
   original). ui-router 0.4.3 `transitionTo` calls `resolveState` for every entered state in one loop and
   `$resolve.resolve` invokes each invocable at once unless it names a parent's resolve. `User.verifyAuth()`
   (user.service.js:53-86) keeps no promise, so a full load of `/#/settings` with a token sends `GET /user` twice (the
   `app` resolve and `ensureAuthIs(true)`), as the port does; rule http.06's single shared request would be a
   different network trace with the same screen. Decision: follow the original. The port's one global
   `beforeEach` (router/index.js) plays `transitionTo`: states kept from the previous path (same name, same own params,
   no reload) keep their views and resolved values; the others are entered, their resolves all started together; a
   resolve that calls `$state.go` supersedes the transition (Vue Router cancels the older navigation); a rejected
   resolve cancels it. I used one global guard rather than the per-route `beforeEnter` of rules routing.04/05 because
   `beforeEnter` does not run the parent's resolve or decide when a kept parent is re-entered.
7. **`$state.go` to the state already shown still writes its URL** (state.js:1038-1055, `shouldSkipReload` then
   `$urlRouter.push`). Flow `login-signed-in`: signed in on the home page, the address is changed to `#/login`;
   `ensureAuthIs(false)` calls `$state.go('app.home')`, the home page stays and the address returns to `#/`. A plain
   `router.push('/')` answers "duplicated" and leaves `#/login` (seen in the first smoke run). `go()` therefore pushes
   with `force: true`; the guard sees that every state is kept (no resolve, same view keys) and marks the transition
   skipped so the title is not reset (no `$stateChangeSuccess` in that branch).
8. **`otherwise('/')`, strict and case-sensitive URLs.** urlMatcherFactory.js:592: `isCaseInsensitive = false,
   isStrictMode = true`. Routes use `sensitive: true, strict: true` and the param pattern `[^/]*` (ui-router's default
   string pattern), so `/#/editor/` matches with an empty slug (rule routing.08 suggested `:slug?` with strict off;
   that would also accept `/#/editor`, which the original sends home). `/#/no/such/page` and `/#/no-such-page` reach
   the catch-all redirect (smoke: both end on `/#/`).
9. **The original logs to the console.** profile.controller.js:8 `console.log(this.profile)` when someone is signed
   in. Kept, logging the raw resolved object (state `profile-favorites-signed-in` logs it once: the parent state is
   kept when switching to the favourites tab).
10. **The original's comment-form bug is kept** (rule check.08): article.html:53 `<list-errors from="...">` binds
    nothing (list-errors.component.js binds `errors`), so comment errors are never shown. The port renders
    `<list-errors from="$ctrl.commentForm.errors">` with no errors.
11. **`<a href="">` clicks** (rule forms.08): angular.js:22179-22199 `htmlAnchorDirective` cancels a click on an `a`
    whose `href` attribute is empty at click time. `@click.prevent` on every such link (home tabs, tag pills, the tag
    tab, the pagination links); `ui-sref` links are cancelled by the click hook (stateDirectives.js `clickHook`), as
    `v-sref` does.
12. **`ng-model`** (rules forms.01-03): inherited `src/lib/ngModel.js` audited against angular.js 1.5.11 `baseInputType`
    (angular.js:24440-24475) and `$$parseAndValidate` (:28367-28392): trims text/e-mail/textarea (`ngTrim`), not passwords; an invalid e-mail is written as
    `undefined`; the model is written only when the parsed value changes, so `formData` is created by the first
    write (`register-invalid` sends `{ user: { email } }` and gets `username` and `password` errors in that order);
    model -> view only when the scope value changes (the comment box and the tag field are emptied by assignment).
13. **Forms without `ng-submit`**: editor.html:8 `<form>` has no handler; the `form` directive prevents the submit of
    a form without `action`. Ported as `@submit.prevent`. Enter in the tag field cannot submit (several text fields
    and no submit button: no implicit submission); `@keyup` with `$event.keyCode == 13` (rule forms.07).
14. **Shared objects** (rule comp.03): the resolved article is shown by two `<article-actions>`, each with
    `<favorite-btn>`/`<follow-btn>` mutating it. The page wraps the resolved object in `reactive` (the router hands out
    `route.meta` unwrapped) and passes the proxy down; the profile likewise.
15. **Controllers that read a binding or the user once** (comp.06): `canModify` (article-actions, comment), `isUser`
    (profile), `listConfig.type` (home), `currentUser` (article) are computed once in setup, never re-derived.
16. **Markdown** (rule http.05). marked 0.3.19 `marked(body, { sanitize: true })` (article.controller.js:14) is matched
    with marked 18.4.2 (`src/lib/markdown.js`): a `Marked` instance with gfm, `breaks: false`; raw HTML escaped by an
    `html` renderer with 0.3.19's `escape()` (not dropped), block HTML turned into an escaped paragraph as 0.3.19's
    lexer does under `sanitize` (marked.js:356-365); heading `id`s as 0.3.19 (`raw.toLowerCase().replace(/[^\w]+/g,
    '-')`, :825-836, e.g. `<h1 id="article-body">`); code blocks with `lang-` classes and 0.3.19's newlines (:794-815);
    tables as 0.3.19 writes them; single `~` not strikethrough; links with a `javascript:`/`vbscript:`/`data:`
    protocol reduced to their text (:900-912); no task-list checkboxes; the source normalised as `Lexer.lex` does
    (:142-147: CRLF, tabs to four spaces, U+00A0, U+2424). Checked by running marked 0.3.19 (npm tarball, in `.tmp/`,
    not part of the port) and the port's function on 49 inputs: every fixture body of the mock API (article, 20 list
    articles), the editor flow's body and 28 edge cases; 42 identical. The 7 that differ are outside the flow's data:
    0.3.19's autolink keeps a trailing `~` in the URL, an HTML comment block keeps one newline less, `- a\n- b\n\n1. x`
    is one list in 0.3.19, the first item of a loose list is tight in 0.3.19, `***x***` nests strong/em the other way,
    `_it_` after `__bold__` is not emphasis in 0.3.19, `1)` is not a list marker in 0.3.19, and
    `[js](javascript:alert(1))` keeps a stray `)` in 0.3.19 (both drop the link). All output stays escaped.
17. **Title** (rule routing.15): app.run.js listener is registered on `$rootScope` before ui-view's, so the state's
    title is set first and a controller's own title (article title, `@user`, `Articles favorited by user`) wins.
    `router.afterEach` sets the state title; the components set theirs in setup, which runs after `afterEach`.
18. **Editor resolve signed out with a slug** (editor.config.js:21): `User.current.username` throws; $q 1.5 passes it to
    `$exceptionHandler` (console.error) and rejects the resolve. Kept (`console.error` + rethrow); not in the flow
    (the flow's editor address has no slug and `ensureAuthIs(true)` sends the visitor home first).
19. **Logout** = `$state.go($state.$current, null, { reload: true })` (user.service.js:50): every state, `app`
    included, re-entered; the header and footer are made again. `reloadCurrentState()` pushes the same address with
    `force` and a reload flag the guard reads.
20. **401 handler** (auth.interceptor.js:14-22): token removed, `window.location.reload()`, then the rejection goes on
    to the caller, as in the original.
21. **`index.html`**: Vite moves the entry `<script type="module">` into `<head>` (the original's `main.js` is at the end
    of `<body>`). A module script is deferred, so it still runs after the body is parsed; nothing visible differs. The
    `.ng-hide` rule is minified by Vite (`@charset` dropped). The Ionicons and Google Fonts links are kept as
    protocol-relative URLs, as in the original. `data-v-app`, which Vue's `mount` puts on the container, is removed.
22. **Textarea initial text**: settings.html:28-32 and editor.html:26-30 have whitespace between the tags (a default
    value that `ng-model` replaces at once). The port's textareas are written empty; the shown value is the model in
    both. The structure check does not read a textarea's text (rule check.09).
23. **`<script setup>` in JavaScript**, not `lang="ts"` as the pack's comp rules write: the task fixes `<script setup>`
    and the inherited code is JavaScript; no TypeScript tooling was added.
24. **HTML comments kept** (`comments: true`): they draw nothing (rule check.07) but keep the whitespace runs around
    them where the original has them.

## Audit of the inherited files

Kept after review (checked line by line against the original): `index.html` (one change: the `uiView` comment),
`vite.config.js`, `vite/ng-whitespace.js`, `src/config.js`, `src/App.vue`, `src/services/*.js`, `src/stores/user.js`,
`src/lib/{filters,hashKey,ngModel,showAuthed,sref}.js`, `src/layout/*.vue`, `src/components/**/*.vue`,
`src/home/HomePage.vue`, `src/auth/AuthPage.vue`, `src/settings/SettingsPage.vue`, `src/editor/EditorPage.vue`.

Changed:
- `src/router/state.js` `go()`: `force: true` (note 7).
- `src/router/index.js`: transition marked skipped when nothing changes, `afterEach` honours it; `setPageTitle` moved to
  `src/lib/pageTitle.js` (the article page needs it; importing it from the router module would be an import cycle).
- `src/lib/markdown.js`: link protocol filter, no task lists, source normalisation (note 16).
- `scripts/copy-assets.mjs`: sha256 check of the copy.

Added: `src/main.js`, `src/article/ArticlePage.vue`, `src/article/ArticleActions.vue`, `src/article/Comment.vue`,
`src/profile/ProfilePage.vue`, `src/profile/ProfileArticles.vue`, `src/lib/pageTitle.js`, `MAPPING.md`, this file.

## Files and URLs read

Workspace files:
- `original/`: `src/index.html`, every file under `src/js/` (all `*.js` and `*.html` of app, config, layout, components,
  services, home, auth, settings, editor, article, profile), `gulpfile.js`, `package.json`.
- `rules/angularjs-to-vue/`: `SKILL.md`, `mappings/*.md`, `checklists/*.md`; `rules/angularjs-to-angular/mappings/*.md`;
  `rules/angularjs-to-react/mappings/*.md`; `rules/angular-to-vue/mappings/*.md`.
- `conduit/flow.json`, `conduit/mock-api/server.mjs`, `conduit/mock-api/fixtures/*.json`,
  `conduit/package-lock.original.json` (versions of angular, angular-ui-router, marked), `conduit/assets/main.css`
  (its head and a search for `ng-` selectors).
- Every file of `conduit/port/` (sources, configs, `package.json`, `package-lock.json`).
- `conduit/port/node_modules/@vue/compiler-core/dist/compiler-core.cjs.prod.js` (`condenseWhitespace`),
  `conduit/port/node_modules/vue-router/dist/vue-router.js` (`pushWithRedirect`, `navigate`, `finalizeNavigation`,
  the history listener).

Registry / web (npm registry only):
- `npm view` of vue, vue-router, pinia, marked, vite, @vitejs/plugin-vue (latest versions).
- `npm pack angular@1.5.11 angular-ui-router@0.4.3 marked@0.3.19` into `.tmp/ref/` (registry.npmjs.org tarballs),
  read: angular.js (`compile` text wrapping ~8612-8630, `ngTransclude` ~31520-31560, `htmlAnchorDirective`
  22179-22199, `ngModel`/`baseInputType`), angular-ui-router `src/stateDirectives.js` (ui-sref, ui-sref-active),
  `src/state.js` (`transitionTo`, `href`, `includes`, `shouldSkipReload`), `src/urlMatcherFactory.js`
  (`format`, defaults, string type), marked `lib/marked.js` (lexer, renderer, `escape`, `unescape`). marked 0.3.19 was
  also run in node to compare markdown output (note 16).

No other port, screenshot, capture or report was opened.
