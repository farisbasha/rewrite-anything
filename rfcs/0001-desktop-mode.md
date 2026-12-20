# RFC 0001: desktop proof mode (Electron, Tauri)

- Status: draft
- Author: @farisbasha
- Date opened: 2026-12-21
- Comment period ends: 2026-12-28

## Summary

Add a `desktop` proof mode: start a desktop application (Electron, Tauri) on a hosted Linux runner under Xvfb at a fixed window
size, drive it, and capture each state as a screenshot of its window and the element tree of its web view, in the folder format of
`rwa web capture`. The captures are judged by the existing `rwa web compare` (structure, pixels) and folded by `rwa web report`.
No comparator, threshold or tolerance changes. Which of the existing checks decides depends on whether both sides draw with the
same engine, and that is fixed per pair before any application is captured (below). The first packs are `web-to-electron` and
`electron-to-tauri`.

## Motivation

The wanted list has desktop pairs (`electron-to-tauri`, `electron-to-flutter`, `nwjs-to-tauri`) marked `proof: gap` with "No
desktop driver". Electron and Tauri applications are web pages inside a native shell, so most of the web mode applies; what is
missing is starting the shell, reaching its web view, and a measured answer to "is the same page drawn the same way by both shells".

## Measured first (hosted ubuntu-24.04, before this design was written)

A spike branch (never merged) built one static page into an Electron 45.8.2 application (Chromium 156) and a Tauri 2.13.1
application (wry 0.58.2, the WebKitGTK 4.1 of Ubuntu 24.04), with the same window size, the same CSS and DejaVu fonts pinned by a
fontconfig file. Three states: a laid-out page with cards and custom-styled controls (`plain`), the browser's default form
controls (`controls`), and text at five sizes (`text`). Each application was started twice from a fresh home directory.

| Measure | Result | Run |
| --- | --- | --- |
| Electron against itself (window grab and CDP screenshot) | 0 px in 3 of 3 states | [50658740937](https://github.com/farisbasha/rewrite-anything/actions/runs/50658740937) |
| Tauri against itself (window grab and WebDriver screenshot) | 0 px in 3 of 3 states | 50658740937 |
| Window grab against the web view's own screenshot, static page, no menu bar | identical in 6 of 6 captures (Electron and Tauri) | 50658740937 |
| The same on a real application ([clipboard-manager-electron](https://github.com/dotenorio/clipboard-manager-electron) 4.1.0, unmodified) | identical in 2 of 4 screens; in 2 a native tooltip window (the pointer rested on a list row) covers part of the grab but not the web view screenshot | [50664243444](https://github.com/farisbasha/rewrite-anything/actions/runs/50664243444) |
| Tray menu of that application read over D-Bus (`com.canonical.dbusmenu`, a minimal StatusNotifierWatcher on a private session bus) | full tree: 28 items with labels, radio and check states, separators, two submenus; clicking an item by label through the same interface opened the About window | 50664243444 |
| A global shortcut sent with `xdotool` (Ctrl+Shift+L) | opened the history window | 50664243444 |
| Electron answers CDP on `--remote-debugging-pipe` (what the web driver uses) | yes | 50658740937 |
| Chrome 158 headless (the web proofs' browser) against Electron 45, same page | 0 px and structure 0.0 dp in 3 of 3 states | [50662041538](https://github.com/farisbasha/rewrite-anything/actions/runs/50662041538) |
| Electron against Tauri, same page, pixel check at its default thresholds | ink match 66.3 %, 76.1 %, 73.7 % (pass is 98.5 %) | 50658740937 |
| The same with four other font settings (hinting none or slight, Chromium font flags) | 66.3 to 76.1 %, no setting moved it a point | [50659550984](https://github.com/farisbasha/rewrite-anything/actions/runs/50659550984) |
| Electron against Tauri, structure, same-browser tolerances (1 dp, 2 %) | 1 of 3 pass (`text`); `plain` fails on 1.5 to 1.9 dp and 3 to 4 % text width | 50658740937 |
| The same captures, structure, the documented cross-renderer floor (8 dp, 15 %) | 2 of 3 pass (`plain`, `text`; worst text size 14 %); `controls` fails | re-judged from 50658740937 |
| Windows (both sides Chromium: Tauri uses WebView2) | not measured: the WebView2 runtime did not start on `windows-2025`, and its silent installer did not finish | |

So: each side is deterministic to the pixel on a static page; the same engine on both sides passes the strict web judge; Chromium
against WebKitGTK cannot pass any pixel check on the same page, and passes the structure check only at the cross-renderer floor and
only with the browser's default form controls styled the same way on both sides. The pointer is an input like the clock: it must be
parked off every window before a grab (the real application also places its window near the pointer). Real application A/A (two fresh starts, each with its own X server and
session bus, pointer parked, [50667172499](https://github.com/farisbasha/rewrite-anything/actions/runs/50667172499)): 3 of 5 screens 0 px
(search, keyboard navigation, About from the tray menu); `history` differs because a pointer event at the moment the window mapped
selected row 6 in one run and row 0 in the other; `after-copy` differs by 16 px, the text caret of the focused search field. Both are
inputs the driver must pin (the web driver already hides the caret with `caret-color: transparent`; the pointer must stay outside
every window from before the application starts, and never move while one is open). Window grab and web view screenshot agreed in 9
of 10 captures once the pointer was parked (the tenth is the caret). The 0 px A/A of the real application gates any pre-registration.

## Design

### What runs

| Part | Electron | Tauri (Linux) |
| --- | --- | --- |
| Start | the application's own binary and entry, unmodified, with flags by command line only | the built binary, unmodified, started by `tauri-driver` |
| Reach the web view | CDP over `--remote-debugging-pipe` (the existing `CdpConnection`) | WebDriver (`tauri-driver` + `WebKitWebDriver`) |
| Element tree | `EXTRACT_TREE_SCRIPT` (the web driver's walker) | the same script, run through WebDriver `execute` |
| Pixels | X11 grab of the application window (`import -window`) | the same |
| Actions | the web flow verbs (tap, type, keys, press, select, scroll, wait) plus desktop verbs: `shortcut` (a key chord sent to the window with `xdotool`), `window` (switch to a window by title), `relaunch` (quit and start again with the same profile) | the same |

A capture folder holds `<state>.png`, `<state>.tree.json`, `<state>.page.json`, as `rwa web capture` writes, so `rwa web compare` and
`rwa web report` read it unchanged. The tree's `source` names the engine that drew it: `web` for Chromium (Electron, and Chrome for a
web original), `web-webkitgtk` for Tauri on Linux. That field is what the structure check already uses to choose its tolerance
floor (`structural/compare.ts`, `sameBrowser`); no code under `src/modes/app/structural/` changes.

### Environment, the same for both sides

Xvfb at 1920 x 1080 x 24, 96 dpi, no window manager (no decorations; a window gets the size it asks for); a fresh `HOME` and XDG
folders per start; `TZ=UTC`, `LANG=en_US.UTF-8`; a fontconfig file that lists only the pinned fonts with hinting off and greyscale
antialiasing; software rendering (`--disable-gpu`, `LIBGL_ALWAYS_SOFTWARE=1`, `WEBKIT_DISABLE_COMPOSITING_MODE=1`,
`WEBKIT_DISABLE_DMABUF_RENDERER=1`); Electron and Tauri versions pinned by the proof folder, the WebKitGTK package version recorded
in `proof-meta.json`. The window size is the original's (from its source); a port must open its window at that size.

### Clock and random numbers

Electron gets the web driver's determinism script through `Page.addScriptToEvaluateOnNewDocument`, as Chrome does. Classic WebDriver
has no script that runs before the page's own, so a Tauri side gets the same script from the proof's test build: the port reads an
environment variable `RWA_DESKTOP_INIT` (set by the capture, the script text from the judge) and passes it to Tauri's
`initialization_script`, the same kind of hook as the Android `RwaRoute` launch argument. An application whose screens show no
time or random value does not need it. A port that ignores it is not deterministic, and its own noise pair shows it.

### Which check decides, per pair (fixed here, before any application is captured)

| Pair | Engines | Structure | Pixels | Can reach `verified` |
| --- | --- | --- | --- | --- |
| `web-to-electron` | Chromium, Chromium | same-browser tolerances | budget from the original's noise (0 px when clean), as web proofs | yes, as web proofs |
| Electron upgrades, `electron-to-*` where the port is Chromium | Chromium, Chromium | same-browser | noise budget | yes |
| `electron-to-tauri` on Linux | Chromium, WebKitGTK | **owner decision** (below) | fails under the existing judge: 66 to 76 % ink on the same page | not under the existing judge |
| `web-to-tauri` on Linux | Chromium, WebKitGTK | as above | as above | as above |
| `electron-to-tauri` on Windows | Chromium, WebView2 | to be measured | to be measured | decided after the measurement |

**Decision needed for Chromium against WebKitGTK.** Under the existing judge, `electron-to-tauri` and `web-to-tauri` on Linux fail on
pixels in every state, whatever the port does. Making them passable means judging a web-against-web pair with a looser judge than web
proofs use today, in two ways, and this RFC does not hide either:

1. Structure at the cross-renderer floor (8 dp position, 15 % text size, colour distance 14) instead of the same-browser floor (1 dp,
   2 %, 3). That floor was measured for a web page against a phone, not for two web engines; on the spike page the worst text-size
   difference was 14 %, inside it by one point. Marking the Tauri tree with another `source` also switches off the same-browser
   findings (border style and colour of every box), not only the tolerances.
2. No pixel comparison in the verdict (reported only).

Options: (a) accept that, with the verdict labelled "structure only" and the status ladder unchanged (such a pack stays
`experimental` until a further RFC allows structure-only proofs to count); (b) keep these pairs at `proof: gap` on Linux and prove
`electron-to-tauri` on Windows, where Tauri draws with WebView2 (Chromium), once that is measured; (c) both. The author's
recommendation is (c): (a) gives a useful, honestly labelled signal now, (b) is the only route to `verified`. Whatever is chosen,
any change to `rwa web report` lands in its own pull request labelled `judge-change`, tests first, self-test byte-compared.

Default form controls (`<button>`, `<select>`, checkboxes, ranges without `appearance: none`) are drawn by the engine, not by the
application, and differ across engines by up to 35 % in size (measured above). That is a porting rule of the pack (restyle the
control from the Chromium user-agent stylesheet, with the stylesheet as evidence), not a tolerance.

### Native parts outside the web view

Menus, tray menus and native dialogs are not in the web view's tree. Electron's tray and Tauri's tray (libayatana-appindicator)
both publish their menus over D-Bus as `com.canonical.dbusmenu`. Measured for Electron (above): the whole tray menu reads as a tree
and an item can be clicked by its label. The driver reads it into `<state>.menu.json` (label, kind, toggle state, enabled, children)
and a menu check compares the two trees exactly (labels, order, kinds, states); a new comparator, so its own pull request with a
planted-defect set. Tauri's tray menu over the same interface is not measured yet. Window menu bars and native dialogs: AT-SPI saw
no Electron application in the spike (`--force-renderer-accessibility` on a private bus); not claimed until measured.

### Trust split

As web proofs: the port is built in a job without a token, captured in a second job without a token, and only screenshots and trees
(data) reach the judge job, which builds and captures the original from its pinned commit. The original runs unmodified.

## Effect on existing work

None. No comparator, threshold, tolerance, schema or self-test fixture changes. A new workflow `desktop-proof.yml` (listed in
`prove-publish.yml`), a new driver under `src/modes/app/drivers/desktop/`, a `desktop` proof kind in `packs/wanted.yaml` with its card.

## Alternatives

- **One capture path per engine (CDP screenshot, WebDriver screenshot).** Measured equal to the window grab without native chrome,
  but a window grab also sees what the shell draws, so it is the one path for both sides.
- **AT-SPI for the whole tree.** Chromium and WebKitGTK expose different accessibility trees for the same page; the web walker gives
  one tree from one script on both sides.
- **A cross-engine pixel comparator.** The same page measures 66 to 76 % ink; any tolerance wide enough to pass it would also pass a
  changed word. Not proposed.
- **Running cross-engine pairs only on Windows.** Possible if WebView2 against Electron measures clean; open until measured.

## Migration and deprecation

Nothing to migrate.

## Decision

(Filled in by the owner when the comment period ends: accepted or rejected, and the reason.)
