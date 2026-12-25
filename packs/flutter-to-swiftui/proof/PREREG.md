# Pre-registration: flutter-to-swiftui

Write this file before any port file exists and commit it on its own: `rwa pack done flutter-to-swiftui` checks that its commit
comes before the first port commit. After the port starts, never edit a section above "Amendments": add an amendment
instead. Cards: `harness/contrib/pack/1-original.md` and `harness/contrib/pack/2-prereg.md`.

Written 24 Dec 2026, before any SwiftUI port file. The same Flutter original is ported to Jetpack Compose by the sibling pack
`flutter-to-compose` (its own PREREG.md): one Flutter application, two native versions.

## Application

<!-- The original application, as it is upstream. Keep every line. -->

- Repository: https://github.com/lenivalestevao/flutter-habit-tracker
- Commit: 1a7bcfa0fa31cff26c418ca500bbabf6fb692652
- Licence: MIT, `LICENSE` at the repository root at that commit (checked 24 Dec 2026: "MIT License, Copyright (c) 2026 Leni Junior")
- What it is and who uses it: "Streaks", a Material 3 habit tracker in plain Flutter (no packages: `ChangeNotifier` store,
  `CustomPaint` charts). A third-party project with no stars or forks yet; we chose it for its size and its deterministic seed,
  not for its user count, and say so here. It is already the original of the verified `flutter-to-expo` pack, so the three ports
  (Expo, SwiftUI, Compose) of one application can be compared.
- Size: 3 screens and a bottom sheet in about 1,200 lines of Dart: Today (summary ring, week strip, habit list, extended FAB), Stats
  (7-day bars, 12-week heatmap, top streaks), Habit detail (stat tiles, week check row, heatmap, delete dialog), New habit sheet
  (text field with validation, icon chips, colour dots, segmented goal, filled button).
- Candidates you looked at and why you did not use them:
  - `xpavle00/Habo` (habit tracker, about 1,600 stars): GPL-3.0, plus SQLite and notification plugins the proof would have to stub.
  - `wger-project/flutter` (fitness, about 1,000 stars): AGPL-3.0 and needs a wger server and an account.
  - `flutter/samples` (veggieseasons and others): Cupertino-styled samples, no single licence id on the repository, demos rather than applications.
  - `felangel/bloc` example `flutter_todos` (MIT): a library demo with a storage plugin; few distinct screens.
  - Our own Streakly Flutter port (`examples/streakly-flutter`): ours, so a port of it would prove our own Flutter code; the task asks for a third-party original.

## Proof kind and setup

- Kind: app (card `harness/contrib/pack-app.md`), comparator `replica`, driver `ios`.
- Device: hosted `macos-26` runner, simulator "RWA CI iPhone 16" (393 x 852 pt, 3 px per pt) on the newest iOS runtime of the image
  (26.5 when written), light appearance, default text size (Large, 100 %), workflow `ios-proof.yml`. The original and the port run
  on the same simulator in the same job; captures of two iOS versions are never compared.
- Original: Flutter 3.50.3, built for the simulator by the committed script `examples/streaks-expo/original/build-original-ios.sh`
  (the same build the `flutter-to-expo` pack is verified with: route hook, accessibility tree on, deep-link scheme, steady caret in
  capture mode). Flutter builds a simulator app only in debug mode, so the original is a debug build.
- Port: SwiftUI, compiled with `swiftc` into a simulator `.app` (no Xcode project), routes opened with the `-RwaRoute` launch argument.
- Data: the original seeds five habits with a fixed pattern relative to today (`HabitStore._seed`, no randomness); the port seeds
  the same pattern. The date is the live date of the run, the same for both apps.
- Capture mode, both sides, proof builds only: steady caret on the New habit sheet, keyboard introduction and QuickType suggestions
  off on the device (the existing steps of `ios-proof.yml`).
- Noise floor: the original against itself, 3 captures per state, before the port is judged.

## What will be compared

| Id | Request or state | How it is reached | Why it matters |
|---|---|---|---|
| today | Today tab: large app bar "Today", summary card with ring and "N of 5 done", week strip with today selected, five habit cards (two done, struck through), extended FAB "New habit", navigation bar | route `/` (original deep link `streaksorig:///`, port launch argument) | the main screen; Material 3 large app bar, cards, strikethrough, FAB shadow and navigation bar rebuilt by hand in SwiftUI |
| habit | Habit detail of "Drink water": back button and delete action, icon and goal line, three stat tiles, "This week: n of 7" with seven check circles (future days disabled), 12-week heatmap | route `/habit/h1` (pushed over Today) | a pushed page with custom-painted charts and check states, including disabled future days |
| new | New habit bottom sheet over Today: drag handle, title, autofocused outlined "Name" field with its floating label and the system keyboard, eight icon choice chips (Water selected), six colour dots (first checked), segmented goal (Every day selected), "Add habit" button | route `/new` | a modal sheet with Material inputs (outlined field, chips, segmented button) and the keyboard inset; the widget kinds a port gets wrong most |

## Pass criteria

- Every state above passes at the project's default thresholds (ink match at least 98.5 %, no solid diff cluster over 150 px²,
  every labelled element of the original found in the port, each within 2 pt), with no waiver and no mask.
- The noise floor of the original is 0 px² on every state with capture mode on; any difference the original has with itself is
  fixed in the setup (clock, seed, caret), never by a threshold.
- Planted defects, one at a time, each scored by `scripts/android-defects.mjs` (scale 3 px per pt) as caught, other finding only
  or missed, with the hosted run named. Predicted before any run (the same ids as the Streaks Expo port, so the ports can be compared):

| Id | Defect | Screen | Predicted |
|---|---|---|---|
| d1-summary-percent | ring percentage 20 points too high | today | caught (ink in the ring, the label differs) |
| d2-habit-name | first habit named Drink tea | today | caught (element "Drink water" missing) |
| d3-tile-gap | habit cards 6 pt apart instead of 10 | today | caught (every card below the first moves) |
| d4-week-selection | no day selected in the week strip | today | caught (a 47 x 70 pt amber cell turns pale) |
| d5-fab-icon | FAB without its plus icon | today | caught (the label moves left, the icon is gone) |
| d8-best-streak | Best streak tile shows the current streak | habit | missed: on this seed the current and best streak of Drink water are equal, so nothing changes |
| d9-heatmap-title | heatmap card titled Last 10 weeks | habit | caught (element text differs) |
| d10-goal-default | Goal starts at 5 days | new | caught (the selected segment moves) |
| d11-colour-order | first two colours swapped | new | caught (two dots change colour, the check moves) |
| d12-best-streak-off-by-one | Best streak one day less | habit | caught (the number changes) |

## Not compared

- **stats.** The original can only be built for the simulator in debug mode, and on the tallest 7-day bars `MiniBars` overflows its
  box, so a debug build paints an overflow stripe that a release build does not. The Compose pack covers stats on Android.
  Planted defects d6 and d7 are on stats and are not run here.
- Dark mode, larger text sizes, landscape and the tablet layout (navigation rail at 840 pt and wider).
- Empty list ("No habits yet"), the name validation errors and the delete dialog: the original's route hook reaches only `/`,
  `/stats`, `/habit/<id>` and `/new`, and the store always seeds demo data; reaching them needs taps, which the ledger run does not do.
- Behaviour after taps (toggling a habit, adding one, deleting one), animations (ring tween, check pop, sheet slide), the blinking caret.
- Physical iPhones and other iOS versions.

## Amendments

<!-- Empty until the port starts. Each change after that: date, what changed, why. Never change a criterion to fit a result. -->

- 25 Dec 2026: the port gained the original's features that no registered state shows: dark mode (themeMode system), the navigation
  rail at 840 pt and wider, the delete confirmation dialog and the implicit animations (ring tween, check pop, bar heights, sheet and
  dialog transitions). Why: the size and memory comparison in `evals/perf/` asks for the same features on both sides. The compared
  states, thresholds and planted defects are unchanged; the proof and the planted defects are run again on the changed port.
