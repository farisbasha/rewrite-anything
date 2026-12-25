# Port log: flutter-to-swiftui

Written while porting the Streaks original (Flutter 3.50.3, lenivalestevao/flutter-habit-tracker at `1a7bcfa0`) to SwiftUI, with
hosted branch runs of `ios-proof.yml` (iPhone 16, iOS 26.5, scale 3) and a launch check on Fida's Mac (`LAUNCH.md`).

## What I read

- The original: `lib/features/today/today_screen.dart`, `lib/features/habit/*.dart`, `lib/core/widgets.dart`, `lib/core/charts.dart`,
  `lib/core/theme.dart`, `lib/data/*.dart`; Flutter 3.50.3 `chip.dart`, `choice_chip.dart`, `segmented_button.dart`, `typography.dart`.
- This repository: `examples/streaks-expo` (the flutter-to-expo port of the same original: colours, icon outlines, the original's iOS
  build script), `packs/flutter-to-expo/mappings/ios-rules.md` (SF tracking, strikethrough), `packs/expo-to-swiftui` (a SwiftUI
  port built with `swiftc`, no Xcode project), `.github/workflows/ios-proof.yml`, `scripts/ios-defects.sh`.

## Log

- Launch check (Fida's Mac, iOS 18.3 simulator): `/new` was blank. The name field did not take focus when set in `onAppear` (the
  view is not in a window yet), and `ViewThatFits` with two copies of the form never focused the visible one. Fixed: focus set on the
  next run-loop turn, one `ScrollView` sized to the form.
- Run 51522748697 (first registered-route run): today 98.03 %, habit 95.15 % (fail), new 99.05 %. On the habit page the week circles
  were 34 pt: Flutter's `SizedBox(width: 34)` inside a cell of (393 − 76) / 7 − 12 = 33.3 pt is clamped to the cell by its tight
  constraints, SwiftUI's `.frame(width: 34)` overflows it. Fixed with the clamped width (run 51529901914: habit 99.42 %, pass).
- Run 51522748697: the sheet's titles ("New habit", "Icon", "Color", "Goal") had frames 3 pt short. Flutter's text node is the line
  box (size × height, the even leading included); SwiftUI's text element is the glyphs' box. Fixed by giving standalone texts an
  accessibility shape over the padded line box (`lineBoxElement`).
- Run 51529901914: today's four switches ("1"/"0") had the whole tile's frame (d = 307 pt). Making every text its own element
  (`accessibilityElement(children: .combine)` on each `Txt`) exposed texts inside labelled cards; reverted to the line box on
  standalone texts only (run 51534820474), but the switches stayed at the tile's frame.
- Run 51534820474: the name field's frame was 63 pt tall: combined on its own, the floating label above the outline joined the
  element. Flutter's text field node is the decorated box (353 × 56): the element now has that shape.
- Run 51542643597: switches still at the tile's frame. The tile's `onTapGesture` sat on the row, which made the row one element that
  took the switch's value. The tap now sits on a background behind the row (run 51551690251: today 98.7 %, habit 99.42 %,
  new 99.05 %, all pass).
- Defect run 51556933410: 7 of 10 caught; d9 and d10 missed against the prediction. d9: the heatmap card's label was a fixed
  string next to its title, so a changed title changed only glyphs. d10: the keyboard covers the goal segments on iOS. Neither defect
  was changed after the run (`DEFECTS.md`).
- Stats is not registered on iOS (PREREG): the original builds for the simulator only in debug mode, where `MiniBars` paints an
  overflow stripe on its tallest bars that a release build does not.

## Sheet launch slide (25 Dec)

- The `new` route opens the sheet with the original's 250 ms slide-in, so a /new capture can land on a mid-transition frame.
  It happened once, in run 51650818675, where d10 was flagged by a diff on the Today background and not by the defect. It did
  not recur in run 51680398060. A capture-side settle wait is tracked in #1182.

## Turned into rules

- `layout.01`: from the week-circle entry (Flutter clamps a fixed size to tight constraints).
- `a11y.01`: from the title-frame entry (a standalone text's element is its line box).
- `a11y.02`: from the switch entries (a tap on a row makes the row one element; put it behind).
- `a11y.03`: from the name-field entry (a text field's element is the decorated box).
- `input.01`: from the launch-check entry (autofocus on the next run-loop turn, never in a `ViewThatFits`).

## Not turned into rules

- Stats on iOS: a debug-build artefact of this original, not of SwiftUI.
- The fixed heatmap label (d9): kept as it was when the defects were registered; a label that follows the title would be the better port.
