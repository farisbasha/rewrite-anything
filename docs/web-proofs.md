# Web proofs on hosted runners

A web-to-web pair (Vue to React, Angular to React, ...) is "proven" when someone else can run the same proof from the same
commit and get the same report. This page describes how a proof is reproduced in this repository's CI on GitHub-hosted ubuntu
runners (the Chrome on the image is the one browser for both sides), how its result enters the [proof ledger](proof-ledger.md),
and how to add a pair. The method and the numbers of the first pair are in [web-to-web.md](web-to-web.md).

Nothing runs on a maintainer's machine and nothing needs a device or a secret.

## What you need on your machine

| Tool | Why |
|---|---|
| Node 22 | builds `rwa`, runs the scripts of the proof folder |
| Chrome or Chromium (`CHROME_BIN`) | captures both sides |
| git, bash | the original is cloned at its pinned commit |
| pnpm, npm | whatever the original and the port need to build (the pair's scripts say) |

A Linux box is the easiest place. A macOS machine works for a pair whose build scripts do (pixel results then only compare with
captures made on that machine: do not mix machines in one comparison).

## A proof is a folder

`packs/<pack-id>/examples/<name>/` (any `packs/*/examples/*/web-proof.json` is picked up, so adding a folder adds a proof):

```text
web-proof.json       the manifest below
build-original.sh    <out-dir>: clones the original at its pinned commit (full 40-character SHA) and builds it
build-port.sh        <port-source-dir> <out-dir>: builds the port; the only step that runs the port's own scripts
flow.json            the states to capture (docs/web-to-web.md, "The loop")
mock-api/            optional: the offline server both apps read; started on mockApi.port during every capture
<portDir>/           the port's source: code, small, no build outputs
README.md            what it is, the numbers, how to reproduce, limits
gate.sh              optional: everything above in order, for a local run
```

`web-proof.json`:

```json
{
  "schema": 0,
  "id": "vue-to-react-conduit",
  "title": "RealWorld (Conduit): Vue 3 to React 19",
  "pack": "vue-to-react",
  "from": { "framework": "vue", "version": "3.5" },
  "to": { "framework": "react", "version": "19" },
  "flow": "flow.json",
  "devices": ["galaxy-a22-5g", "desktop-1280"],
  "portDir": "react-conduit",
  "buildOriginal": "build-original.sh",
  "buildPort": "build-port.sh",
  "mockApi": { "script": "mock-api/server.mjs", "port": 18095 },
  "stack": [{ "id": "react", "version": "19", "package": "react" }],
  "failOn": "any"
}
```

`stack` is optional: each entry is shown in the [version matrix](proof-freshness.md#what-the-catalog-shows). With `package`, the
hosted run records the version installed in the port's `node_modules` after the build, so the monthly `fresh` run shows which
version moved. `build-port.sh` must honour `RWA_FRESH=1` (the monthly run: ignore the lockfile and install the newest versions
the ranges allow); `check.mjs` refuses a script that does not mention it.

`failOn` is what the hosted run must reach for the job to be green: `any` (every state passes both comparators, what `verified`
needs) or `none` (report only; use it while a port is still being fixed). Optional fields for a port that runs on a server:

```json
{
  "app": "tennis-shop",
  "portServer": { "script": "start-port.sh", "port": 18096 },
  "pageChecks": { "console": true, "withoutJavaScript": ["home", "product"] }
}
```

- `app`: the slug of this application. Required for every proof of a pack after its first one; the ledger then counts the pack as
  [proven on N applications](proof-ledger.md#more-than-one-application), and needs every one of them to pass.
- `portServer`: `start-port.sh <built-dir> <port>` starts the port's server in the foreground (`exec`), for example `next start`. It
  runs in the capture job, which has no token, next to the mock API; the port is captured at that address instead of from a static
  folder. The built folder must hold everything the server needs (its production `node_modules` too).
- `originalServer`: the same for an original that cannot be served as files, for example a PHP site such as WordPress:
  `start-original.sh <built-dir> <port>` runs in the judge job (read-only token) after `build-original.sh`, in the foreground, and must
  stop what it started when it gets SIGTERM. Use it only when the original renders on a server: a static original is served as files.
  `startSeconds` (both servers, default 60, at most 600) is how long the capture waits for the first answer. The two servers may use the
  same port: the sides are captured one after the other, so a port of a site that writes absolute addresses can answer at the original's.
- `reset`: `reset.sh original|port` runs before every capture run of that side (both runs of the noise pair and each retry), after its
  server is up. Use it when a side keeps data that the flow changes: a database that a sign-in or a form writes to. Without it the second
  run starts from what the first one wrote and the noise pair differs (on `nextjs/saas-starter` a state that invites a new member shows
  "Invitation sent" in the first run and "already been sent" in the second). The script must put the side back to the same data each
  time and leave its server answering.
- `original`: `{ "repo": "https://github.com/<owner>/<app>", "sha": "<40-character commit>" }`, the original this proof builds. The
  judge job records it in the ledger entry; `check.mjs` refuses a `sha` that does not appear in `build-original.sh`. It is what an
  application alias is checked against ([proof-ledger.md](proof-ledger.md#application-aliases)).
- `pageChecks.console`: the captures record console errors and uncaught exceptions, and a state fails when the port reports one that
  the original does not. This is how a hydration mismatch is caught: React repairs the page, so the settled screenshot looks right.
- `pageChecks.withoutJavaScript`: for these states the address is loaded once more with JavaScript off, and the structure check compares
  that page with the original's loaded page. Only HTML rendered on the server with its data passes. Pixels and structure of the
  settled page cannot tell a server render from a fetch in the browser.

A state fails when any of its checks fails, and each check is listed in the report's `comparators`.

Both build scripts read the API address from
`WEB_PROOF_API` (default `http://127.0.0.1:18095`, the same value the workflow sets) and bake it into the app.

`node scripts/web-proof/check.mjs` validates every folder (CI runs it): the manifest, the files it names, executable scripts and a
full pinned SHA in `build-original.sh`.

## Reproduce it yourself

```bash
npm ci && npm run build
RWA=$PWD/dist/src/cli.js packs/vue-to-react/examples/conduit/gate.sh /tmp/conduit-work
```

`gate.sh` is five steps, the same ones the workflow runs, each a script you can call alone:

| Step | Script | Output |
|---|---|---|
| build the original | `build-original.sh <out>` | the built Vue app |
| build the port | `build-port.sh <src> <out>` | the built React app |
| capture one side, twice per viewport | `scripts/web-proof/capture.sh <pair> <app> original\|port <out>` | `<out>/<device>/<side>-a`, `-b`: a screenshot and an element tree per state |
| judge | `scripts/web-proof/compare.sh <pair> <original-out> <port-out> <out>` | per viewport `structural.json`, `pixel.json`, `pixel-tolerant.json`, `pixel-noise-original.json`, diff images; then `proof-report.v0.json` |
| summary | `scripts/web-proof-summary.mjs <out>` | a table per viewport |

## The report: one proof report v0 for both comparators

`rwa web report <out> --flow flow.json --title ... --from vue --to react` (called by `compare.sh`) folds the structural and the pixel
result of every viewport into **one** `proof-report.v0.json`, the format the ledger takes:

- one result per state and viewport (`article@desktop-1280`), `pass` only when the structure check **and** the replica check pass it;
  the reasons of each comparator are listed with a `structure,` or `replica:` prefix; the metrics carry the pixel numbers and a
  `structure` object;
- `comparator` is the combined comparator older readers know (`web-same-browser`, thresholds: the pixel budget and its source, the
  structural tolerances); the optional `comparators` array lists the two that decided. A reader that does not know `comparators`
  ignores it, and it never changes `summary.verdict`;
- `noiseFloor` is the original against itself (`measured` only when both comparators had their noise pairs), and the pixel budget is
  derived from it (0 px when clean);
- a hand-typed pixel budget looser than the floor appears in `waivers` with its justification;
- a state the flow lists that no comparator produced fails the report; a viewport missing one of the two comparators is an error.

## The hosted workflow

`.github/workflows/web-proof.yml` ("Web proof (hosted)"), started by hand (Actions tab, `pair` = an id or `all`) or called by the
schedule. Four jobs; the port's code never runs in a job that has a token:

| job | token | runs | output |
|---|---|---|---|
| `plan` | read | `scripts/web-proof/plan.mjs` lists every `web-proof.json`; git only for the port commit and tree | the matrix |
| `build-port` | none (`permissions: {}`) | the pair's `build-port.sh` (from **`judge_ref`**) on the sources of **`port_ref`**: the port's own npm scripts run here and nowhere else | the built port, plain files |
| `capture-port` | none | loads the built port in Chrome and captures it twice per viewport | screenshots and element trees (data) |
| `judge` | read | checks out **`judge_ref`**, builds `rwa`, builds and captures the original from its pinned commit, judges the two sets of captures **as data**, writes the report, validates it, gates on `failOn` | `proof-report.v0.json`, `proof-meta.json`, the captures and diffs, as an artifact |

A pull request therefore cannot change how it is judged: the flow, the build scripts, the pin and `rwa` come from the judge commit.
The remaining exposure is the port's JavaScript running in headless Chrome without Chrome's own sandbox (hosted runners do not
allow it), in a job with no token, no secrets and nothing worth reading; dispatch the workflow for refs a maintainer has read anyway.

### Into the ledger

The weekly (`repro`) and monthly (`fresh`) runs of [proof freshness](proof-freshness.md) call this workflow too, with one automatic
retry before a failure counts. A run started by `workflow_dispatch` or the schedule is picked up by `prove-publish.yml` (it lists "Web proof (hosted)"): it
validates the report as data, recomputes the verdict, attests the report and appends an entry for the pack, exactly as for API proofs
([how an entry gets in](proof-ledger.md#how-an-entry-gets-in)). `proof-meta.json` carries `mode: web`, the judge commit, the port commit
and git tree, and the stack versions the judge itself used (Chrome, node, the runner image; the two framework labels come from
`web-proof.json`). Check it with `rwa ledger pull && rwa ledger show <pack>` and `rwa ledger verify --attest`. First entry: `vue-to-react`, run 49682185037, attestation verified. Second: `angular-to-react`, run 49887974216. Third: `react-vite-to-nextjs`, run 49910092674.

```bash
gh workflow run web-proof.yml -f pair=vue-to-react-conduit
```

A `run-proof` label on a pull request runs the same workflow as a preview for the web proof folders the pull request touches
(see [Who runs the hosted proof](#who-runs-the-hosted-proof)); a preview never writes the ledger.

## Who runs the hosted proof

- **A maintainer, for the ledger:** dispatch "Web proof (hosted)" from `main` (judge and port both `main`), or with `port_ref` set to a
  pull request's commit after reading it. Only that path writes the ledger.
- **A contributor, for a preview:** open the pull request, a maintainer reads it and adds the label `run-proof`. The workflow
  [proof-request.yml](../.github/workflows/proof-request.yml) runs for every `packs/*/examples/*/` web folder the pull request touches
  and every `examples/api-*/` API folder, pinned to the commit as it was when the label was added (only a label added by someone with
  write, maintain or admin access counts; see [the recorder split](ci.md#pull-request-workflows-the-recorder-split)). When the folder already exists on
  the base commit, the BASE supplies the flow, scripts and pins and only the port comes from the pull request; a folder that is new in
  the pull request is judged by its own scripts (a preview: the maintainer must have read them first). The result is a comment on the
  pull request; the label is removed so new commits need a new look.

## Add another pair

1. `rwa new pack <from>-to-<to>` and pick the web driver (or reuse a pack of the same direction).
2. `rwa new web-proof <pack-id> <name>` writes the folder above with every `TODO(proof)` to fill.
3. Pick an MIT (or other permissive) sample with a real router and a deterministic data source; pin the commit in `build-original.sh`.
4. Write the flow file, the mock API and the port. Run `gate.sh` until every state passes both comparators at 0 px; report every state,
   including the failing ones. Add seeded defects like [`mutants.sh`](../packs/vue-to-react/examples/conduit/mutants.sh).
5. Open the pull request, add `run-proof` for a preview, ask a maintainer for the ledger run.

## Sign-in and the frozen clock

The page's clock is frozen (2 March 2026 unless the flow says otherwise), the browser's cookie jar is not. An application that sets
a cookie "for one hour" from the page's clock sets one that has already expired, and the sign-in is lost without an error: both sides
then show the sign-in page and match. Put `"now": "2030-01-15T09:00:00Z"` in the flow file, and look at the original's signed-in captures
before you trust them. For a control without text (an icon button, a `div` with a handler) use `{ "click": "<css selector>" }`.

## Dialogs

A page that calls `alert`, `confirm` or `prompt` stops until the dialog is answered. The capture answers each one as a person who clicks
OK (`confirm` is accepted, `prompt` gets its default text) and writes it, in order, under `dialogs` in the state's `<state>.page.json`
(with `--console`). Dialogs are recorded, not compared: no check reads them yet.

## Behaviour: keys, Enter and selects

`type` sets a field's value and fires one `input` event, which is enough for React, Vue and Angular forms. Older code often listens
to the keyboard instead: jQuery `.on('keyup')`, AngularJS `ng-keyup`, a validation plugin that checks on `keyup` or `focusout`, a tag
field that adds its tag on Enter. For those use real key events:

| Action | What the page receives |
|---|---|
| `{ "keys": { "selector": "<css>", "text": "<s>" } }` | focus, then per character `keydown`, `keypress`, `input`, `keyup` |
| `{ "press": "Enter", "selector": "<css>" }` | one key (`Enter`, `Tab`, `Escape`, `Backspace`, `ArrowDown`, `ArrowUp`, `Space` or one character) on the focused element, or on `selector` after focusing it; Enter in a form field submits the form as it does for a person |
| `{ "select": { "selector": "<css>", "value": "<v>" } }` | the option is chosen, then `input` and `change` |

## Pages that load other pages, and script animations

**A new page.** A `tap`, `click` or `press` that loads another page (a link, a form submitted the classic way, a handler that sets
`location.href` after a request) is followed: the capture waits for the new page, lets it settle and restarts its random sequence, as
after a `start` address. So is a `start` or `goto` address whose page sends the visitor on while it loads (a dashboard that redirects
to the sign-in page when nobody is signed in). Multi-page sites (most jQuery applications) are captured this way.

**Script animations.** The page's clock is frozen by default, so an animation that times itself with `Date.now()`, as jQuery's
`fadeIn`, `fadeOut`, `slideUp` and `animate` do, never ends: the capture shows a half-faded state no person sees. CSS animations
and transitions are switched off for the capture and are not affected. For such a page put `"clock": "running"` in the flow file:
the clock starts at `now` (or the default date) on each page load and runs at real speed, and a `wait` after the action lets the
animation finish. A page that shows seconds or a live timer then differs between two captures; the noise floor shows it.

## How timing is handled

One place for the rules; the sections below say more about each. Everything here is what `src/modes/app/drivers/web/capture.ts` and
`flow.ts` do today.

- **Same input on both sides.** One `flow.json` drives both captures, and every state starts from a fresh page load, so a state
  never depends on another. The actions are the ones in [Behaviour: keys, Enter and selects](#behaviour-keys-enter-and-selects):
  `type` sets the value and fires one `input` event, `keys` sends `keydown`, `keypress`, `input` and `keyup` per character, with no
  pause of its own between characters.
- **The clock is frozen.** Unless the flow says `"clock": "running"`, every `Date.now()` and `new Date()` answers `now` (default 2
  March 2026) and `performance.now()` stands still. Timers still fire in real time: only the readings of the clock are frozen.
  `Math.random` is seeded and CSS animations and transitions are switched off.
- **A running clock, for script animations.** A `fadeIn` or `slideUp` that times itself by `Date.now()` never ends under a frozen
  clock. With `"clock": "running"` the clock starts at `now` on each page load and runs at real speed; add a `wait` after the action
  to let the animation finish ([details](#pages-that-load-other-pages-and-script-animations)).
- **How a capture settles.** After every action a capture waits for fonts, two animation frames and 120 ms, then for the page's own
  `setTimeout` calls of more than 0 and up to 5 s (`TIMER_WAIT_MS`), and takes the capture once no new such timeout has been set for
  500 ms. The wait is bounded at 5.5 s, so a page that keeps setting timeouts still settles. An action that loads a new page waits for
  that page's load (up to 30 s) first.
- **What the wait does not cover.** `setInterval`, timeouts longer than 5 s, and requests in flight are not tracked. A request is
  covered only by the 500 ms quiet period, so a slow response needs a `wait` in the flow.
- **Toasts.** By default the wait above means a toast that removes itself is gone before the capture, on both sides. For two web
  sides, `"timeouts": "no-wait"` stops tracking the page's timeouts and takes the capture two frames and 120 ms after the action, with
  the toast on screen ([details](#toasts-and-the-pages-own-timeouts)). Decide it in the pre-registration.
- **Debounced search.** Both sides receive the same typed text (`keys`, so the key handlers run). The capture then waits for the
  debounce timer, if it is a `setTimeout` of up to 5 s, and for the quiet period, and is taken after the results have been drawn.
  A 300 ms debounce and a 500 ms one both end before the capture. A debounce that is longer than 5 s, or built on `setInterval`, is not
  waited for: add a `wait`.
- **Polling.** A page that refreshes itself on `setInterval` is not waited for, so a capture can fall before or after a refresh. The
  noise pair (the original captured twice) shows it as a difference between the two runs; check it before you trust the states.
- **A modal in the middle of an animation.** CSS animations and transitions are off, so a modal that opens with a CSS transition is
  captured open. A modal opened by a script animation (`fadeIn`, `animate`) needs a running clock and a `wait`, as above, or it is
  captured part-way.

### Not compared yet

- **Timing itself.** Only the states at the capture points are compared. A 300 ms debounce that became 500 ms, with the same state
  once it has settled, passes; so does a toast that lives 1 s instead of 4 s: with the default `wait` both are gone at the capture, with `no-wait` both are on screen.
  `steps` on an action records when the page changes ([When a change happens](#when-a-change-happens)), but nothing compares it yet.
- **Anything between the capture points**: how the state got there, in what order, or how long a loading state showed. The captures
  are one screenshot and one element tree per state. `"changes": true` on an action also captures the states the page settles in
  during that action, in order ([Changes inside a step](#changes-inside-a-step)); how long each one lasts is still not compared.
- **Animations.** CSS animations and transitions are switched off, so their duration, easing and whether they play are not compared.
  A script animation is compared only at the moment of the capture.
- **Intervals and polling**: the refresh rate of a page that polls is not compared, and a state that depends on which refresh the
  capture fell on is a source of noise, not a result.
- **Time-dependent output under a frozen clock**: relative times ("5 minutes ago") and live clocks show the same value on both sides
  and never change. Under a running clock they differ between captures (see the noise pair).
- **Requests in flight** and the order in which responses arrive: the mock API answers both sides the same way, and a state is
  captured after the page went quiet, not while it waits.
- **Events the capture never sends**, such as hover and focus-driven timing ([Limits](#limits)).

## Toasts and the page's own timeouts

After a load or an action a capture waits for the timeouts the page set of up to 5 s (`TIMER_WAIT_MS`), so a toast or flash
message that removes itself is gone when the capture is taken. That is needed when the other side is a native application, whose
capture settles for seconds and cannot be taken inside such a timer. It also means a toast is never compared: a port that drops its
toaster looks the same as one that keeps it. When both sides are web pages captured by this driver, put `"timeouts": "no-wait"` in the
flow file: the page's timeouts are not tracked and each capture is taken two frames and 120 ms after the action on both sides, with
the toast on screen. Default `"wait"`. Decide it in the pre-registration, before the port: changing it later changes what the states
show on both sides.

## Changes inside a step

A state is captured where its actions end. A toast that shows and goes away, a "Saving…" line replaced by the saved row, or a
spinner that ends in an error message all happen inside one step, and a port that drops the toast or shows the wrong message on the
way can end in the same state. Put `"changes": true` on the action whose way there you want compared:

```json
{ "name": "home-toast", "actions": [{ "tap": "show toast", "changes": true }] }
```

While that action runs, the capture watches the page. As soon as the DOM changes, the page's timers are paused: every `setTimeout`
of more than 0 ms and every `setInterval` stops and keeps the time it had left. Once the DOM has then stayed still for two animation
frames and 50 ms, and the page looks different from the last change captured (its element tree, not the time), a screenshot and an element
tree are written to `changes/<state>.<n>.png` and `.tree.json` next to the state's own capture, numbered from 1 in order over the
whole state. Then each timer is started again with the time it had left, in the order it was due, each as its own task; an interval
fires its next tick after the time that was left and then keeps its period. Because the timers stop at the first DOM change, no timer
can fire before that change is captured: two timeouts 100 ms apart give two changes however slow the machine is. The state the action ends in is not written there again: it is the state's own capture, or the
start of the next action. A state that cannot be reached leaves no changes, and a page load in the middle of a capture leaves no
screenshot without its tree.

When the changes of a state were not all followed, the capture says so in `changes/<state>.unfollowed.json`, with the reasons:
`no-changes-option` (no action of that state has `"changes": true`), `capped` (the wait after an action used its whole extension,
below), `never-settled` (the page redrew on every frame) or `navigated` (a page load dropped a change while it was captured). It is
written only in a flow that uses `changes`, or when `changes/` is already there, and a capture again removes the old one.

Compare the changes the way you compare states, folder against folder, without `--flow` (every change either side has is judged, so
a toast the port never shows is a change the port lacks, and fails):

```sh
rwa web compare original/changes port/changes --noise original/changes,original-b/changes
rwa web compare original/changes port/changes --pixel --device desktop-1280 --noise original/changes,original-b/changes
```

A change the original showed in both of its captures (the folder compared and a `--noise` folder) and the port never did, while
the port followed the changes of that state (it has a `changes/` folder and no `<state>.unfollowed.json`) and its own capture of
that state is there, did not fail and loaded, is reported as `change-missing` with `"changeMissing": "port"`: "the port has no change
numbered n (it showed fewer changes than the original)". That is a difference the comparison found, so a planted-defect run counts
it as caught. Anything else that is missing stays "not captured" and fails without having been judged: a change missing on both
sides, a change seen in one capture of the original only (no `--noise`, or the two captures disagree), a change of the original
that shows nothing, a name that is not `<state>.<n>`, a change only the port has, a port that did not follow the changes of that
state, or a port whose state failed or did not load (part of #1201).

Read the result with three things in mind:

- **Changes are paired by number.** When one side settles once more than the other (a spinner the port shows for one paint longer, an
  extra "Saving…" line), every later change is compared with the wrong one and fails. The first failing number is where the two
  sequences part; the ones after it say little on their own. The same goes the other way: a port that shows the same states but
  merges two of them into one change (they came within two frames and 50 ms of each other) has one change fewer, so its last
  number is reported `change-missing` although nothing was skipped. A `change-missing` is a false alarm in that case: look at the
  PNGs of the numbers before it to see which one holds two states.
- **Two empty folders prove nothing.** No change on either side means the watched action showed nothing between its start and its
  end on either side, or that the option is on an action that changes nothing. Check that the original's folder has the changes you
  expect before you trust a pass.
- **The noise pair matters more than for states.** When the original captured twice does not give the same changes, that step's
  sequence depends on timing and cannot back a verdict.

The proof workflow (`compare.sh`, `rwa web report`) does not read `changes/` yet (open in #1201); until it does, the changes are a
check you run yourself next to the proof.

When to use it: steps whose transient states are part of what the visitor is told (toasts, flash messages, inline "saved" or error
lines, loading states that a slow response would show), on a flow whose two sides are both web pages captured by this driver.

Limits:

- Timers are paused, requests are not: a response that arrives, or an animation frame, can still change the page during a capture.
  The screenshot and the tree are then taken again (up to three times) until they agree, and the state fails when they never do.
- Changes that do not come from a timer (a response, a promise, an animation frame) and follow each other within two frames and
  50 ms are one change. A page that redraws on every frame (a `requestAnimationFrame` ticker) never stays still: nothing is
  captured, its timers stay paused until the wait below ends, and the capture prints a warning.
- After the action the capture waits as usual for the page's timeouts, and also until 500 ms have passed without a new change, so an
  interval that ticks a few times is followed to its end. The time spent paused is added to that wait, at most 5 s in all, so a page
  that keeps pausing cannot hold a state open forever. Past that, the state is captured as it is.
- It needs the deterministic page with `"timeouts": "wait"` (the default): with `no-wait`, or with `--no-deterministic`, a flow with
  `changes` is refused. Only flows with `changes` get the pausing timers; every other capture is unchanged.
- A timeout of 0 ms, a `MessageChannel` message, a promise or a request is not a timer the capture pauses: what they do runs on
  during a capture (the screenshot and tree are retaken until they agree, as above).
- With `"clock": "running"`, `Date.now()` keeps running while the timers are paused, so a page that times itself by the clock sees
  more time pass than its timers do.
- When the wait after the action uses its whole 5 s extension for paused timers, the capture prints a warning: the page may have
  changed further after the last change written.
- More than 20 changes in one action fail the state: a page that never stops changing has no sequence to compare.
- The `unfollowed` marker does not catch every capture that missed changes, so a `change-missing` can still be a capture gap:
  - a page that settles once and then redraws on every frame gets no `never-settled` (it did settle once), and the changes after
    that first one are not followed;
  - a port captured by an rwa older than the marker (before #1204) has none, even for a state without the option or with a capped
    wait;
  - the rule only checks that a `--noise` folder other than the two compared has the change, so a noise pair made of port captures
    (or of anything other than a second capture of the original) counts as the second capture of the original.
- It records which states the page went through and in what order, not when: a 300 ms debounce that became 500 ms gives the same
  changes ([Not compared yet](#not-compared-yet), #1116).

An action takes one of the verbs above plus, where it applies, `nth`, `selector`, `changes` and `steps`. Any other key is refused, so a
misspelt `"change": true` stops the capture instead of being ignored.

Cost: each change captured is one screenshot and two element trees, and the page's timers are paused for that long. On a hosted
runner (vue2-to-vue3, `home-toast` with one change, desktop) the capture of that state took 8.61 to 8.62 s with the option against
8.18 to 8.74 s without, and the 16 states of the control row 73.3 s with it and 72.4 s without: two rows of one run each, so the
difference is within the runner's noise, not a benchmark (web-mutants 51757588554 and 51757594461, `[timing]` lines). Across the
earlier runs the option added 0.1 to 0.3 s to that state. The time that
does add up is the comparison: one structural and one pixel comparison more per viewport for `changes/`.

Tried on vue2-to-vue3 (beauty-boilerplate) on throwaway branches, not on the pack's own flow: `"changes": true` on the `show toast`
tap of `home-toast`, three toast defects planted in the port, written before the runs.

| Row | State capture (structure, pixel, strict pixel, console) | `changes/` without the option | `changes/` with the option (structure, strict pixel) |
| --- | --- | --- | --- |
| control (port unchanged) | pass | nothing to compare | pass, pass |
| toast never shown | pass (missed) | nothing to compare (missed) | fail, fail: `home-toast.1` shown by the original, never by the port (`change-missing`) |
| toast text `hello` → `hullo` | pass (missed) | nothing to compare (missed) | fail, fail: text differs `"hello"` / `"hullo"` |
| toast type success → info | pass (missed) | nothing to compare (missed) | fail, fail: left border `#0000ff` in the port, `#008000` in the original |

So with the option all three defects fail the comparison of `changes/` on both checks and the control passes. Without it all three
pass. Until #1201 the toast that is never shown was reported "not captured" on the port, and the defect runner printed `error, error`
for it (neither caught nor missed) in every run below; since #1204 it is `change-missing`, and the run on that code printed `fail,
fail` (caught): web-mutants 51770491434 on the final code (51764496344 on the first version of the rule, same verdicts). The original captured twice gave the same change
(`home-toast.1`) both times.

Runs: web-mutants 51757588554 (with) and 51757594461 (without), on the code of this page. Superseded, each on earlier code:
51744672417 and 51744678931 (before string intervals, the top-frame check and the capped-wait warning), 51734461337 and 51734464961 (timers paused only once the DOM was still), 51729048182 and 51729051575 (before a captured change
restarted the quiet period), and 51638121964 and 51638127005 (timers held, not paused). All five pairs gave the same verdicts. The findings quoted in the table, and the pixel counts (66 px for the text, 280 px for the
type, 0 px for the control against a noise floor of 0 px), are from the artifacts of the superseded run 51729048182; the runs on the
final code were read from their logs only.


## When a change happens

A 300 ms debounce that became 500 ms ends in the same state, so the captures agree. Put `steps` on the action to record **when** the
page changes after it:

```json
{ "name": "search", "actions": [{ "keys": { "selector": "#q", "text": "ab" }, "steps": { "ms": 25, "count": 24, "read": ["#results"] } }] }
```

The page's timers are paused before the action and put on a clock that only the capture moves. After the action the page is read (step
0). Then the clock moves `count` times by `ms`, the timers due by then fire, and the text of every visible element that each selector in
`read` finds is read again. `<state>.steps.json`, next to the state's own capture, has for each selector the text `before` the action,
the step at which it `first` changed (`null`: never) and every later change. Here a 300 ms debounce gives step 12 and a 500 ms one
step 20, however slow the machine is.

- `Date.now()` and `performance.now()` start at the flow's `now` and move with the steps, for code that checks the clock when its timer
  fires (lodash's `debounce`).
- Timers due inside one step fire in due order, each with the clock at its own due time, so a timer set by another one lands on the
  right step. The page gets its 0 ms timeouts and two animation frames before it is read.
- A timer that was already running before the action, such as a polling interval, counts from its whole delay: the real time it had
  left differs in every capture.
- After the last step the timers go on in real time and the state is captured as usual.

It records, it does not judge: no comparison or proof reads `<state>.steps.json` yet (#1116). Capture the original twice first: when the
two do not give the same steps, that state's timing depends on something else and says nothing about the port.

Limits:

- It needs the deterministic page with the default frozen clock and `"timeouts": "wait"`. An action takes `steps` or `changes`, not
  both, and a `goto` takes no `steps`. An action that loads another page fails the state.
- Requests are not stepped. A response lands on the step that is running when it arrives, so use a mock API that answers at once.
- Compare the steps, not the text: the timers run in real time until the action, so a counter can show another number in every capture.
- Not on the stepped clock: timers with a string handler, timers inside an iframe or a worker, and the time an animation frame gets.
- `ms` goes up to 1000 and `count` to 400. Each step takes at least two animation frames.

## Vue 3 and the frozen clock

Vue 3's event wrapper stamps each event with `Date.now()` the first time a Vue listener sees it, and skips a later listener whose own
`Date.now()` stamp is not earlier. With a frozen clock every stamp is equal, so when a child's Vue listener handles a click first (a
`<router-link>`), a parent's `@click` (a dropdown that closes itself) never runs. A person never sees this; only a capture under the
frozen clock does. Vue 2 compares the event's real `timeStamp` and is not affected. A state reached by a click on an element with nested
Vue 3 listeners can therefore differ from what a person sees, on the Vue 3 side only.

When a flow with a `tap` or `click` runs on a Vue 3 page under the frozen clock, `rwa web capture` prints one warning. The remedy is
`"clock": "running"` in the flow file (see above for what a running clock costs). The clock itself is not changed: a captured Vue 3
state under the default clock stays as it was. Other code that compares `Date.now()` stamps behaves the same way and is not detected.

A flow with an action the driver does not know (a misspelt verb, `hover`) is refused when it is read; before, the action was skipped
and the state was captured without it.

## A state that did not load

A state is judged only when both pages loaded. It is reported "not captured", and fails a proof, when:

- a capture is missing (the flow could not reach the state, the capture stopped), or
- a capture has no visible element at all (a blank page, a crash before the first render, #650), or
- the port's page threw an uncaught exception the original's did not (recorded with `--console` in `<state>.page.json`) **and**
  shows none of the landmarks and headings of the original's state (at least two, matched by role, element and words): the
  application replaced the whole page with its own error ("Application error: a client-side exception has occurred"). Either
  signal alone is not enough: a guard or redirect defect shows another page without an exception, which is a real difference and
  is judged as usual, and a page can throw and still draw. Hidden and visually hidden items are not part of the shell.

When every capture is there, the original's page loaded and only the port's page did not render (the last two cases on the port
side), the state also carries `notLoaded: "port"`. In a planted-defect run the runners print `blank` for it instead of `error`, and
the row counts as **caught** ("the page did not render") when the clean control row rendered the same states: the defect broke the
page a visitor sees. Everything else that is not captured (a missing capture, the original not loading, a build failure, a capture
server crash) stays `error`, neither caught nor missed.

Re-judged on the captures of the newest ledger run of each web pair (17 pairs, 622 states over both viewports): the exception-and-shell rule fires on no port
state and on no noise pair of the original, and on none of 5,962 desktop pairings of one state's original with another state's port
(a wrong page without an exception). Without `--console` (the runners of angular-to-react, angularjs-to-angular,
angularjs-to-react, jquery-to-react, react-vite-to-nextjs conduit and vue-to-react) the exception is not recorded and the rule
cannot fire; such an error page is judged as a page. The runners of codeigniter-to-laravel, gatsby-to-nextjs,
nextjs-pages-to-app-router and react-vite-to-nextjs tennis-shop score from the proof report and do not print `blank` yet.

## Limits

The capture serves the built folder the way a static host does: the file, then `<path>.html`, `<path>/index.html`, the export's `404.html` (status 404), then the single-page fallback `index.html`, so a multi-page export such as Next.js `output: 'export'` can be proven. Same browser on both sides; fonts and the browser build change pixels, so compare captures of one run only. Behaviour after the
first paint, scrolling, hover and focus, animations and dark mode are not covered, and server rendering only for the states a proof lists
in `pageChecks.withoutJavaScript`
([what is not proven](web-to-web.md#what-is-not-proven)). The port's JavaScript runs unsandboxed in a token-less job (above).
