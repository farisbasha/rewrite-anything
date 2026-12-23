# Pre-registration: class-components-to-hooks

Written 23 December 2026, **before any line of the port exists**. The original was built (react-scripts 1.1.1 on node 22, macOS)
to check that it builds from the committed lockfile, then captured on the hosted workflow with an unchanged copy of itself in the
port's place (branch `hooks-pack/scout`, not merged; runs 51156152831 and 51160363664), only to check that every state below is reached
and shows what its row says. Nothing was ported.

Why this pair: hooks, Server Components and most new React APIs work only in function components, and a lot of React code in
production is still written as classes (`componentWillMount`, `componentWillReceiveProps`, `this.setState`, inheritance between
components). The port changes only how components are written: React, Redux, react-redux `connect`, the router, the build and every
dependency version stay the same, so any difference the proof finds comes from the class-to-hooks rewrite.

## Application

- Repository: https://github.com/gothinkster/react-redux-realworld-example-app
- Commit: ee72eba4056392c95a27bc48d385d3f54ba38a18
- Licence: MIT, `LICENSE.md` at that commit (copyright 2020 GoThinkster)
- What it is and who uses it: the React + Redux implementation of RealWorld (Conduit), the reference front end the RealWorld
  project lists for React; about 5,500 stars and 2,500 forks on GitHub. React 16 (`^16.3.0`, resolves to 16.14.0), Redux 3,
  react-redux 5 `connect`, react-router 4 with react-router-redux 5 (`ConnectedRouter`, browser history), superagent, marked,
  built by react-scripts 1.1.1 (webpack 3).
- Size: 9 routes (home, article, profile, profile favourites, login, register, settings, editor new and edit), 30 source files,
  about 2,300 lines; **13 class components** (App, Header, Home, Article, CommentInput, Login, Register, Profile, ProfileFavorites,
  Settings, SettingsForm, Editor, ListErrors) and 17 function components.
- Candidates you looked at and why you did not use them: this is the catalogue's sample (`packs/wanted.yaml`), and the pack
  catalogue already notes it as a class-component application (`packs/react-to-svelte/proof/PREREG.md`, a second-application
  candidate there; `packs/cra-to-vite/proof/PREREG.md` dropped it for that pair because it exercises little of a build migration,
  which is not what this pair changes). No other candidate was built.

What of the class API it exercises, and what it does not:

| Part of the class API | Here |
|---|---|
| `componentWillMount` (side effect before the first render) | App (token, current user), Home, Article, Profile, ProfileFavorites, Editor, Settings form (seeds `this.state` from props by mutating it) |
| `componentWillReceiveProps` | App (redirect after `redirectTo` is set), Editor (slug change, not reached by the flow), SettingsForm (copies `currentUser` into the form on every re-render of its parent that carries a user) |
| `componentWillUnmount` | Home, Article, Profile, ProfileFavorites, Login, Register, Editor: each dispatches its page's unload action |
| `this.state` / `this.setState` | SettingsForm (five fields, merged), CommentInput (emptied after a post) |
| inheritance between components | `ProfileFavorites extends Profile`, overriding `componentWillMount` and `renderTabs` |
| handlers bound in the constructor | Login, Register, Editor, SettingsForm, CommentInput |
| **Not exercised** | `componentDidMount`, `componentDidUpdate`, `getDerivedStateFromProps`, `getSnapshotBeforeUpdate`, `shouldComponentUpdate` / `PureComponent`, error boundaries, refs (`createRef`, callback refs), `contextType`, `forceUpdate`, `defaultProps` on classes. The pack's rules for these are backed by the React documentation only and are marked so. |

## Proof kind and setup

- Kind: web (`harness/contrib/pack-web.md`), the hosted workflow "Web proof (hosted)" on GitHub-hosted ubuntu runners with the
  image's Chrome, both sides in the same run. No local Chrome capture is made for this pack (shared machine rules of this lane).
- Setup: [examples/conduit/](../examples/conduit/). The original is built from its pin by `build-original.sh`: the committed
  lockfile `package-lock.original.json` (the repository has none; resolved from its own ranges on 23 December 2026) is copied in,
  and exactly two lines of the checkout are replaced: the API root in `src/agent.js` (the public demo API) points at the offline
  mock, and the stylesheet link `//demo.productionready.io/main.css` (404 today) points at `/main.css`, the same archived copy
  `angularjs-to-react` uses. The port is built by `build-port.sh` with the same lockfile, the API root from `REACT_APP_API_ROOT`.
  Data: `mock-api/`, written for this pack, stateless (every answer depends only on the request), the RealWorld spec's errors.
  Sign-in: jake@example.com / jakejake; the token is kept in `localStorage`, so no cookie expires under the frozen clock (the
  default, 2 March 2026). Viewports: `galaxy-a22-5g` (phone) and `desktop-1280`, light only (the app has no dark mode).
  The ionicons and Google Fonts stylesheets of `index.html` are not reachable offline on either side; both fall back the same way.

## What will be compared

21 states x 2 viewports = 42 results ([examples/conduit/flow.json](../examples/conduit/flow.json)). Every state starts from a fresh
page load and an empty `localStorage`; signed-in states sign in through the form first.

| Id | Request or state | How it is reached | Why it matters |
|---|---|---|---|
| home | global feed page 1, tags, signed-out banner | load `/` | Home loads in `componentWillMount`: the effect must fetch the same lists once |
| home-tag | tag feed | click the first popular tag | the tag tab and the tag list (dispatch from a child handler) |
| home-page-2 | page 2 of the global feed | click page link 2 | pagination state in Redux, page link 2 active |
| unknown-route | an address no route matches | load `/no-such-page` | App renders only the header: the app-loaded gate |
| article | article, Markdown, comments, signed-out prompt | load `/article/how-to-train-your-dragon` | Article loads in `componentWillMount` |
| article-from-list | article opened from the feed | click a preview | one navigation: Home's unload and Article's load in the order the port chose |
| profile | profile, My Articles | load `/@anna` | Profile loads in `componentWillMount` |
| profile-favorites | profile, Favorited Articles | load `/@anna/favorites` | the subclass ProfileFavorites (own load, own tabs) |
| profile-tab-switch | Favorited Articles opened from the profile | load `/@anna`, tap Favorited Articles | Profile unmounts and ProfileFavorites mounts on the same store slice |
| profile-no-image | user without picture or bio | load `/@ben` | empty values rendered the same |
| login | sign-in form | load `/login` | |
| register | sign-up form | load `/register` | |
| login-invalid | error: wrong password | type email and password, submit | the 422 error line; typed values kept in Redux |
| register-invalid | error: blank fields | type only the email, submit | one error line per blank field, in order |
| home-signed-in | signed in | sign in | the redirect App performs in `componentWillReceiveProps`; Your Feed tab |
| settings-filled | settings form edited | sign in, Settings, type a bio | form state seeded from props before the first render, then merged per field |
| settings-error | error: username emptied | sign in, Settings, empty the username, Update Settings | the API's 422 error line; the error clears the user (header signed out) and the form keeps what was typed: Settings does not re-render on submit (its store slice is shallow-equal, `inProgress` is already true since sign-in), so SettingsForm's `componentWillReceiveProps` runs only when the user is cleared and copies nothing (seen in run 51156152831) |
| editor-filled | new article typed | sign in, New Post, type three fields and a tag | the editor's load in `componentWillMount`, its fields in Redux |
| editor-invalid | error: blank fields | sign in, New Post, title only, Publish | the API's errors for the blank fields, the title kept |
| article-comment | comment posted | sign in, open the article, type and post a comment | CommentInput's local state is emptied, the new comment listed |
| logout | signed out again | sign in, Settings, logout button | the redirect to a signed-out home page |

## Pass criteria

- Every one of the 42 results passes the structural compare and the replica (pixel) compare at the project's default thresholds,
  with the budget measured from the original against itself, and the console check; no waiver.
- The noise floor (the original against its own second capture) is 0 px; if it is not, the cause is fixed in the setup
  (data, clock, ordering), never in a threshold.
- Each capture of the original shows what the row above says (checked by opening the screenshots of the first hosted run); a state
  that shows the sign-in page, a spinner or an empty page on both sides is reported as not covered, not as a pass.
- At least 5 planted defects, one at a time, each a realistic class-to-hooks mistake (a dropped merge of `setState`, an effect
  with the wrong dependencies, a missing cleanup, a form that is not reset or not emptied, a changed text), each recorded as
  caught or missed with the reason, scored from a hosted run.

## Not compared

- Behaviour that leaves no trace in the final page: the order and number of requests, Redux actions, intermediate renders and
  flashes before the page settles (an effect runs after the first paint, `componentWillMount` before it), React's development
  warnings (the build is production).
- Development-only behaviour: StrictMode (the app does not use it), hot reload, `redux-logger`.
- Adding a tag with Enter (the editor's `onKeyUp` handler): in both scout runs the capture's Enter key, after `keys` or after
  `type`, added no tag pill to the original's page, so the state would show nothing of the handler; the cause was not found.
- Hover and focus styles, scrolling, the address bar, the document title.
- Deleting an article or a comment, favouriting, following, editing an existing article (`/editor/<slug>`), saving settings
  successfully: they change data the stateless mock does not keep, or their result page is already compared.
- Other browsers, dark mode, other React versions (both sides run React 16.14.0), server rendering.

## Amendments

<!-- Empty until the port starts. Each change after that: date, what changed, why. Never change a criterion to fit a result. -->

- 23 December 2026: the row `editor-invalid` is not covered. Opening the screenshots and page logs of run 51172506630 (both
  viewports) shows that the original never draws the API's errors: `reducers/common.js` (unchanged upstream code) reads
  `action.payload.article.slug` for every `ARTICLE_SUBMITTED`, so the 422 response throws `TypeError: Cannot read properties of
  undefined (reading 'slug')` and the Publish button stays disabled. The state stays in the flow and is judged (the port throws the
  same error), but it is reported as not covering the error list. Neither the row nor the criteria were changed.
- 23 December 2026 (second amendment, written before the flow changes; the port is unchanged): three states are added, each to
  reach a difference the first planted-defect run (51174650281) could not, so 24 states x 2 viewports = 48 results. Predictions
  read from the pinned source, to be checked on the screenshots of the branch run:

  | Id | How it is reached | What the original should show | Targets |
  |---|---|---|---|
  | login-to-register | load `/login`, type an email and a password, follow "Need an account?" | an empty sign-up form: Login's `componentWillUnmount` dispatches `LOGIN_PAGE_UNLOADED`, which empties the `auth` slice that Register also reads | `login-unload-dropped` (the typed email would stay in the sign-up form) |
  | settings-reopened | sign in, Settings, type a bio, click the Settings link of the header again | the bio of the current user again, the typed one gone: the new location re-renders Settings, and SettingsForm's `componentWillReceiveProps` copies the user into the form on every re-render that carries one | `reset-deps-narrowed` (same user, so the typed bio would stay) |
  | profile-to-own | sign in, open `/@anna`, click the header's link to `/@jake` | still anna's profile and articles: the same Profile stays mounted and `componentWillMount` does not run again | `profile-deps-added` (would load jake) |

  `seeded-in-effect` gets no state: the effect copies the same values right after the first paint, so no settled page differs, and it
  is expected to stay missed. The pass criteria are unchanged; if the original does not show what a row says, the row is reported
  as not covering its target, as `editor-invalid` was.
- 23 December 2026 (third amendment, after the branch runs, before any further flow change):
  branch proof run 51274059046 passed 48 of 48, and the screenshots of the original match the rows `settings-reopened` and
  `profile-to-own`. The row `login-to-register` does not: the original's sign-up form shows the email and password typed on the
  sign-in form, not an empty form, so the prediction was wrong and the state does not separate `login-unload-dropped` (planted-defect
  run 51274067307: missed, 0 px). The likely reason, not traced: after `LOGIN_PAGE_UNLOADED` the `auth` slice has no `email` or
  `password`, the fields get `value={undefined}`, and React leaves an input whose value prop becomes undefined with the text it has.
  The row stays as it is (it shows what the original does). One state is added, 25 x 2 = 50 results:

  | Id | How it is reached | What the original should show | Targets |
  |---|---|---|---|
  | login-error-to-register | load `/login`, sign in with a wrong password (as `login-invalid`), follow "Need an account?" | the sign-up form without the error line, if the unload re-renders Register from the emptied slice (`errors` gone); if Register is not re-rendered the error line stays and the state does not separate the defect | `login-unload-dropped` (the error line would stay) |
