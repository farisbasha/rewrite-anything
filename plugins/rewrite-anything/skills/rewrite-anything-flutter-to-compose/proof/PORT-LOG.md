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
  width plus Flutter's paddings. With subpixel text the painted chip is 1.2 dp short of Flutter's on every chip (run 51532175591).
- Run 51535359337 (with the noise floor, 100 on every screen): new at 97.26 %, the rest passing. The chip outlines made most of the
  difference, then the goal segments and the name field.
- Runs 51538379798 to 51543988532: chip width. Widening the layout slot by 1.2 dp instead of the painted chip changed nothing at first
  (51538379798, same 97.26 %), then widened every gap. The original's element frames are the slots, so the slot was calibrated on
  them: with 4.2 dp added every chip frame came out exactly 3.8 dp wider (51543988532), so 0.4 dp. The painted chip is the slot plus
  1.2 dp, overflowing it evenly (drawn 2.2 dp narrower than the slot, every outline was 9 px off, 51546281726). Run 51548089742: 97.68 %.
- Run 51542038515 and later: Flutter places each chip at a fractional x (20 dp is 52.5 px), Compose on whole pixels. Each chip is
  placed at the floored x and drawn shifted by the remainder (`FlutterWrap`, a `graphicsLayer` translation); the goal segments the same
  way (run 51550319155: 97.75 %).
- Run 51550319155: the goal block sat 1 px low (each text line above rounds its height up) and the segment labels 3 px left of
  Flutter's, in every segment. Spacer 1 px shorter, labels shifted 1.14 dp (**calibrated**; run 51552627640: 98.32 %).
- Run 51552627640: the name field's hint (bodyLarge) 2 px lower than Flutter's: one more calibrated role shift (run 51554647879: 98.45 %).
- Run 51554647879: every chip outline 1 px low. Flutter centres the 37.7 dp chip in its 48 dp slot at 13.52 px, Compose rounds to 14;
  drawn back by the remainder (run 51557511847: new 98.98 %, all four screens pass, noise floor 100).
- The sheet came out 2 px taller (626 dp in Flutter, every spacer rounded up in Compose) and so 2 px higher: capped at 626 dp, the form
  scrolls (run 51530238660: the sheet's top edge on the same pixel row as the original's).

## Turned into rules

- `layout.01`: from entries 2 and 3 (fractional layout and rounded paddings).
- `layout.02`: from entry 2 (pinned row heights).
- `text.01`: from entry 5 (subpixel text).
- `text.02`: from entry 6 and the bodyLarge entry (glyph shift per role, calibrated).
- `layout.03`: from the fractional x and y entries (chips, goal segments).
- `a11y.01`: from entry 2 (a card's label spans the card).
- `input.01`: from entry 4 (no IME in the proof build).
- `widgets.01`: from the chip entries (slot width from the element frames, painted chip 1.2 dp wider).

## Not turned into rules

- The detail page keeping plain padding (entry 4): one page of this application, measured, no general cause found.
- The 626 dp sheet cap (entry 8): the height is this sheet's own content.
- The goal segment label shift and the 1 px shorter spacer above the goal: measured on one sheet, no general cause beyond `layout.01`.
