# Pre-registration: angular-to-vue

Written 21 December 2026, **before any line of the port exists**. Nothing of the Vue port is written yet. The original and its
build are the ones the `angular-to-react` proof already runs on hosted runners (same commit, same lockfile, same build script); the
offline API is the one of the `angularjs-to-angular` proof (same fixtures, with the RealWorld API's answers to writes), so forms can
be submitted and their errors shown.

Why this pair: Angular applications are large and long-lived, and teams that move to Vue keep HTML templates but lose modules,
dependency injection, RxJS and the Angular forms and router. Each of those needs a new home in Vue 3: services with DI become
composables or Pinia stores, observables become refs, computed values and watchers, functional route guards become Vue Router
navigation guards, reactive forms become reactive objects with their own validity, pipes become plain functions, `@if`/`@for`
become `v-if`/`v-for`, interceptors become one fetch wrapper, and an app initializer becomes an awaited step before `mount`.

## Application

- Repository: https://github.com/realworld-apps/angular-realworld-example-app (moved from `gothinkster/angular-realworld-example-app`;
  the old address redirects; the `angular-to-react` proof clones it under the old name)
- Commit: a7a19c511b0b25aab1d929a4c0fe6ba55aaeff5c
- Licence: MIT, `LICENSE` at that commit (copyright 2023 Thinkster)
- What it is and who uses it: the Angular implementation of the RealWorld "Conduit" application, the reference Angular sample of the
  RealWorld project (5,650 stars and 3,514 forks on GitHub, read with the GitHub API on 21 December 2026); a blogging site with sign-in, feeds, tags, profiles, an article editor
  and comments.
- Size: 63 files under `src/`, about 2,450 lines of TypeScript and templates without the tests; 8 routes (home, tag, sign-in, sign-up, settings,
  editor with an optional slug, article, profile with 2 child routes); 26 states compared at 2 viewports (52 results).
- Candidates you looked at and why you did not use them: none other for the first application. This original is already built,
  pinned and captured clean by the `angular-to-react` proof, so the only new things here are the Vue port and the states that the
  richer mock makes reachable. A second Angular application that uses route **resolvers**, `NgModule`s, class-based guards, an
  `async` pipe over a `Subject` shared by several components and custom pipes with arguments is the first candidate for a second
  application of this pack (card `pack.28`).

What the original uses (Angular 21.2.12, standalone components, zoneless change detection, built by `ng build`):

| Part of Angular | Here |
|---|---|
| standalone components, `@Input` (setters too), `@Output` + `EventEmitter`, `<ng-content>` | 16 components; inputs set through setters (`app-list-errors`, `app-article-preview`) |
| signals: `signal`, `update`, `set` | page state of every page, read by the templates |
| services with DI (`@Injectable({ providedIn: 'root' })`, constructor injection, `inject()`) | `UserService`, `JwtService`, `ArticlesService`, `CommentsService`, `TagsService`, `ProfileService` |
| RxJS | `BehaviorSubject` user and auth state with `distinctUntilChanged`, `combineLatest` over route params and the user, `switchMap`, `shareReplay`, `catchError`, `tap`, `timer` retry, `takeUntilDestroyed`, the `async` pipe, `*rxLet` of `@rx-angular/template` |
| router | `provideRouter`, lazy `loadComponent` and `loadChildren`, child routes with a nested `<router-outlet>`, path params, query params (`?feed=following`, `?page=2`), `routerLink`, `routerLinkActive` with and without `exact`, `router.navigate` |
| functional guards | `canActivate` returning an `Observable<boolean \| UrlTree>` (`requireAuth` sends to `/login`), and the reverse guard on `/login` and `/register` (refuses while signed in) |
| app initializer | `provideAppInitializer` waits for `GET /user` when a token is stored, before the first navigation |
| `HttpClient` + functional interceptors | API prefix, token header, error normalisation with a global 401 sign-out |
| reactive forms | `FormGroup`, `FormControl` with `nonNullable`, `Validators.required`, `Validators.email` called by hand, `addControl`, `patchValue`, `reset`, `formControlName`, `[formControl]`, `(ngSubmit)`, `[disabled]="!form.valid"`, `<fieldset [disabled]>` |
| structural directive | `*ifAuthenticated` (`TemplateRef`, `ViewContainerRef`) |
| pipes | `date` (`longDate`, `yyyy`), `async`, custom `defaultImage`, custom async `markdown` (`marked` + `DomSanitizer`) |
| events | `(keyup.enter)`, `(click)` |
| `[ngClass]`, `[hidden]`, `[innerHTML]` | buttons, tabs, the tag tab of the home page, the article body |
| **Not exercised** | route **resolvers** (`resolve`), `NgModule`s, class-based guards, `canDeactivate`, `canMatch`, a `**` route, `@Injectable` services provided per component, `ChangeDetectorRef`, `@HostListener`, `@ViewChild`, template-driven forms (`ngModel`), animations, i18n, server rendering |

Resolvers are part of this pack's goal but not of this original. Their rules are written from the Angular and Vue Router
documentation only and are marked as such in `mappings/`; the second application must exercise them.

How the original is built and served (`examples/conduit/build-original.sh` is the `angular-to-react` script, only the repository
address and the comment changed):

- `build-original.sh` clones the pinned commit, initialises the `realworld` submodule at the app's own pin (stylesheet and logo),
  installs the locked dependencies with bun 1.4.5 (fetched from npm, install scripts off) and runs `ng build`.
- One line of the checkout is replaced, nothing else: the API prefix of `api.interceptor.ts` points at the offline mock.
- `mock-api/server.mjs`: the `angularjs-to-angular` mock, unchanged except its first comment: the fixtures of
  mutoe/vue3-realworld-example-app, 422 answers with the API's error object for a wrong password and blank fields, a different list
  per page, the visitor's feed and every write only with the token of the one mock user.

## Proof kind and setup

- Kind: web (card `harness/contrib/pack-web.md`), `rwa web capture` and `rwa web compare` through the hosted workflow `web-proof.yml`.
- Setup: the original and the port are built as static folders and captured in the Chrome of the GitHub-hosted ubuntu runner, the
  same browser for both sides, at the two viewports of the other Conduit proofs: `galaxy-a22-5g` (phone, 384 x 762, touch) and
  `desktop-1280` (1280 x 900), light mode. Frozen clock at the default (2 March 2026) and seeded random numbers; the token is kept
  in `localStorage`, so no cookie expires. Every state starts from a fresh page load and an empty `localStorage`; signed-in states
  sign in through the form first. Path addresses (`/profile/plumrx`), served with the single-page fallback of the capture server.
- Target: Vue 3.5 (`<script setup>`, Composition API), Vue Router 5, Pinia 4 for the signed-in user and the auth state, Vite 8,
  `marked` at the original's locked version (17.0.6) with a sanitiser for the article body. No RxJS and no Angular package in the
  port.
- What the port is written from: the original's source files at the pin. Read as well, and only for what they learned about the
  rendered DOM of this same original: the `angular-to-react` pack's `mappings/what-the-check-sees.md` and its port's source (the
  texts with their spaces, the host elements). The Vue Conduit application of mutoe is **not** read or adapted: it is another
  application, and adapting it would not be a port of this one.
- Noise: the hosted run measures the original against its second capture in the same job. For reference, the `angular-to-react`
  hosted ledger run of the same original passed 20 of 20 results at 0 px.

## What will be compared

[examples/conduit/flow.json](../examples/conduit/flow.json): 26 states, 52 results. Ten of them are the states of the
`angular-to-react` flow (some with more steps); the others reach guards, query parameters, the initializer, the forms' validity and
the API's errors, which the `angular-to-react` proof did not.

| Id | State | How it is reached | Why it matters |
|---|---|---|---|
| home | home | page load | global feed from the list component, tags through `*rxLet`, signed-out banner (`*ifAuthenticated="false"`) |
| home-tag | home-tag | tap on a popular tag | `routerLink` to `/tag/:tag`, the `[hidden]` tag tab shown, the tag feed fetched |
| home-page-2 | home-page-2 | tap on page link 2 | `@Output` `pageChange`, `router.navigate` with `?page=2`, offset 10, link 2 active |
| feed-signed-out | feed-signed-out | load of `/?feed=following` | the home page's `combineLatest` over the user and the query sends a visitor who is not signed in to `/login` |
| unknown-route | unknown-route | load of `/no/such/page` | no `**` route: the header and the footer only, no invented not-found page |
| article | article | deep link | `markdown` pipe (async, sanitised), `date` pipe, tags, comments, signed-out comment prompt |
| follow-signed-out | follow-signed-out | Follow tapped on the article page, signed out | the follow button's `switchMap` over `isAuthenticated` sends the visitor to `/login` |
| profile | profile | deep link | `loadChildren`, the profile page and its first child route |
| profile-favorites | profile-favorites | deep link | the second child route, `routerLinkActive` with `exact` on the tabs |
| favorite-signed-out | favorite-signed-out | heart on the first preview, signed out | the favourite button sends the visitor to `/register` |
| login | login | page load | reactive form, submit disabled while invalid, the reverse guard passes |
| register | register | page load | the same component, `addControl('username')` |
| login-invalid | login-invalid | wrong password, submitted | the error interceptor's `{ errors, status }`, the list of the API's 422, typed values kept, fieldset enabled again |
| login-bad-email | login-bad-email | malformed e-mail and a password, submitted | `Validators.email` called in `submitForm`: "email is invalid" without a request; the form must submit despite `type="email"` |
| register-blank-password | register-blank-password | username, e-mail and a password of three spaces, submitted | `Validators.required` accepts spaces, so the request goes out and the API answers "password can't be blank" |
| settings-signed-out | settings-signed-out | load of `/settings` | `requireAuth` returns a `UrlTree` to `/login` |
| editor-signed-out | editor-signed-out | load of `/editor` | the same guard on a child route of `editor` |
| home-signed-in | home-signed-in | sign-in form | the token interceptor, the auth state stream in the header, the Your Feed tab, Global Feed active |
| your-feed | your-feed | sign in, Your Feed | `?feed=following`, the feed endpoint with the token, Your Feed active |
| reload-signed-in | reload-signed-in | sign in, then a full load of `/settings` | the initializer reads the stored token and loads the user before the guard of `/settings` runs |
| login-signed-in | login-signed-in | sign in, then a full load of `/login` | the reverse guard refuses the first navigation: header and footer, an empty outlet |
| settings-filled | settings-filled | sign in, Settings, bio and password typed | `patchValue` from the current user, then edited; Settings active in the navigation |
| editor-filled | editor-filled | sign in, New Article, three fields typed, two tags typed and added with Enter | `(keyup.enter)` adds a tag pill and resets the field |
| editor-invalid | editor-invalid | sign in, New Article, title typed, Publish | the API's errors for the blank fields in the API's key order, the title kept |
| article-signed-in-comment | article-signed-in-comment | sign in, full load of the article, comment typed and posted | own article (Edit and Delete), `[formControl]` on a textarea, the new comment on top, the box reset |
| profile-own-signed-in | profile-own-signed-in | sign in, own name in the navigation | `combineLatest` of the profile and the user: Edit Profile Settings instead of Follow |

## Pass criteria

A state passes only if **all** of these pass, with no waiver, no ignore rule and no hand-typed tolerance:

1. structure, at the default same-browser tolerances;
2. replica, pixel budget = the noise floor of the original measured in the same run (0 px if it stays clean);
3. console (`pageChecks.console`): no uncaught exception and no console error that the original does not have;
4. a state that is not captured fails.

- Every state at both viewports (52 results) passes; otherwise the application is recorded as failed, with the failing states named.
- The proof that counts is the hosted run of `web-proof.yml` from `main` after the port is merged; it writes the ledger entry.
- The whole port is written before anything is compared, so the **first** complete run measures what the rules alone achieve. Its
  numbers are kept as they are. A fix after it is allowed, logged in `proof/PORT-LOG.md` with the finding it fixed. No change to a
  comparator, a tolerance, the flow, the mock or this state list after the port starts; a necessary one is reported under
  "Amendments" with its reason.
- Planted defects, written now and run after the port is final, one at a time in a copy of the port, through the same judge
  (`web-mutants.yml`: structure, default pixel and strict pixel), with an unchanged copy of the port as the control. Each row is
  reported as caught or missed with the reason; a missed row stays in the table. These 22:

| Id | Defect | Area | State | Expected |
|---|---|---|---|---|
| text-changed | "Global Feed" reads "Global Feeds" | template | home | caught: text differs |
| element-missing | "Read more..." removed from each preview | template | home | caught: element missing |
| outline-class-swapped | the heart button gets `btn-outline-secondary` instead of `btn-outline-primary` | `[ngClass]` | home | caught: colour differs |
| nbsp-removed | the `&nbsp;` between the icon and "New Article" removed | whitespace | home-signed-in | caught: the label touches the icon |
| space-kept | a space written between the heart icon and the slot, where Angular drops the whitespace-only node | whitespace | home | missed expected: the projected count starts with its own space, and two spaces collapse into one |
| errors-sorted | the error list iterates the keys sorted instead of in the API's order | list errors | editor-invalid | caught: lines swapped |
| enter-adds-no-tag | the tag field listens to Space instead of Enter | events | editor-filled | caught: no tag pills |
| page-offset-wrong | page 2 asks for offset 20 instead of 10 | article list | home-page-2 | caught: another list |
| login-errors-dropped | the 422 of the sign-in request not shown | interceptor, forms | login-invalid | caught: error list missing |
| favorite-no-redirect | a heart tapped while signed out stays on the home page | RxJS `switchMap` | favorite-signed-out | caught: home instead of sign-up |
| token-header-missing | the fetch wrapper sends no `Authorization` header | interceptor | your-feed | caught: the feed answers 401, the visitor is signed out |
| guard-missing | `/settings` without the signed-in guard | guards | settings-signed-out | caught: an empty settings form instead of sign-in |
| reverse-guard-missing | `/login` without the guard that refuses signed-in visitors | guards | login-signed-in | caught: the sign-in form instead of an empty outlet |
| initializer-not-awaited | the app mounted before the stored token is checked | initializer | reload-signed-in | caught: the guard sees no user and sends to `/login` |
| novalidate-missing | the forms rendered without `novalidate` (Angular's forms module adds it) | forms | login-bad-email | caught: the browser blocks the submit, no error list |
| required-trims | the form's required check trims the value | forms | register-blank-password | caught: submit stays disabled, no error list |
| home-active-everywhere | the signed-in Home link active without exact matching | `routerLinkActive` | settings-filled | caught: Home drawn active |
| header-reads-once | the header reads the user once when mounted instead of following the store | RxJS stream to Vue reactivity | home-signed-in | caught: signed-out navigation after sign-in |
| date-format-default | the `longDate` pipe replaced by the browser's default date format | pipes | article | caught: "11/1/2020" instead of "November 1, 2020" |
| comment-box-kept | the comment box keeps the posted text | forms | article-signed-in-comment | caught by the pixel checks (the structure check does not read a textarea's value) |
| own-profile-missed | own profile shows Follow instead of Edit Profile Settings | `combineLatest` | profile-own-signed-in | caught: button differs |
| markdown-unsanitised | the article body rendered with `v-html` without the sanitiser | pipes, security | article | missed expected: the fixture body holds nothing a sanitiser removes; only a review or a unit test sees it |

## Not compared

Scrolling below the first viewport, hover and focus styles, animations (switched off for capture), the screens between a
navigation and its settled page, deleting an article or a comment, following and favouriting while signed in, saving settings,
publishing a valid article, editing an existing article (`/editor/:slug`), sign-out, the global 401 sign-out of an expired token,
the "unavailable" auth state and its retry timer (needs a failing `GET /user`), the real API, other browsers, server rendering (both
are browser applications), Angular versions other than 21.2 and Vue versions other than 3.5.

## Amendments
