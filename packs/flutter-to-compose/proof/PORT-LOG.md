# Port log: flutter-to-compose

Written while porting the Streaks original (Flutter 3.50.3, lenivalestevao/flutter-habit-tracker at `1a7bcfa0`) to Jetpack Compose,
with hosted branch runs of `android-proof.yml` (pixel_6, API 34, 2.625 px/dp).

## What I read

- The original: `lib/features/today/today_screen.dart`, `lib/features/stats/stats_screen.dart`, `lib/features/habit/*.dart`,
  `lib/core/widgets.dart`, `lib/core/charts.dart`, `lib/core/theme.dart`, `lib/data/habit_store.dart`.
- This repository: `examples/streaks-expo` (the flutter-to-expo port of the same original: geometry, colours, icon outlines, the
  original's build script and route hook), `packs/flutter-to-expo/mappings/measured-on-emulator.md`, `examples/streakly-compose`
  (Gradle setup, `scripts/android-defect-patch.mjs` planting), `.github/workflows/android-proof.yml`, `scripts/android-defects.*`.

## Log

- Run 51520471512: the first draft did not compile (`nativeCanvas` not imported). The workflow builds the port before booting the
  emulator, so a compile error costs two minutes, not twenty.
- Run 51521734652 (first full run): today 88.3 %, habit 98.5 %, stats 98.7 %, new 96.1 %. Card labels covered only the text (Flutter's
  `Semantics` on a `Card` or `InkWell` spans the whole card, the check circle included), and every fixed row came out 1 px taller:
  Compose rounds each padding and spacer to whole pixels (12 dp = 31.5 px becomes 32), Flutter keeps them fractional.
  Fixed: labels on the whole card, rows pinned at Flutter's height (72 dp tiles and week cells, 132 dp summary).
- Run 51524942501: stats passed. Today 94.8 %: the tile content sat 1 px right and below. Flutter lays out 20 dp (52.5 px) as a
  fraction and its content lands on the lower pixel; Compose rounds 52.5 up to 53. Fixed with a padding that floors the start and top and
  ceils the end and bottom (`flutterPadding`), and a column arrangement that accumulates fractional gaps (`flutterSpacedBy`).
- Run 51528022118: today 96.5 %, but the detail page dropped to 97.7 % with the floored padding (its content is not on the 52.5 px
  grid in the same way), so it went back to plain padding (run 51530238660: 98.7 %, pass). The new sheet showed the IME bar: hiding the
  keyboard once can come before the focus asks for it, so the proof build keeps hiding it for two seconds.
- Run 51528022118: long lines drifted 2 to 3 px. Compose's default `TextMotion.Static` rounds each glyph advance; Skia places glyphs at
  fractional advances. `TextMotion.Animated` (linear, subpixel text) fixed it (run 51530238660: today 97.4 %).
- Run 51530238660: glyph tops of the same text differ by role: headlineMedium 3 px higher in Compose, titleMedium 2 px lower,
  labelMedium 2 px higher, the rest within 1 px. The Expo port of this original had measured the same 2 px on the ring label
  (titleMedium). A calibrated shift per role fixed it (run 51532175591: today 98.85 %, pass).
- Chips: Compose rounds each part of a chip, which made them 1 to 2 px narrower; the width now comes from the label's measured line
  width plus Flutter's paddings. With subpixel text the measured width is 1.2 dp short of Flutter's chip on every chip (run 51532175591).
- The sheet came out 2 px taller (626 dp in Flutter, every spacer rounded up in Compose) and so 2 px higher: capped at 626 dp, the form
  scrolls (run 51530238660: the sheet's top edge on the same pixel row as the original's).

## Turned into rules

- `layout.01`: from entries 2 and 3 (fractional layout and rounded paddings).
- `layout.02`: from entry 2 (pinned row heights).
- `text.01`: from entry 5 (subpixel text).
- `text.02`: from entry 6 (glyph shift per role, calibrated).
- `a11y.01`: from entry 2 (a card's label spans the card).
- `input.01`: from entry 4 (no IME in the proof build).
- `widgets.01`: from entry 7 (chip width).

## Not turned into rules

- The detail page keeping plain padding (entry 4): one page of this application, measured, no general cause found.
- The 626 dp sheet cap (entry 8): the height is this sheet's own content.
