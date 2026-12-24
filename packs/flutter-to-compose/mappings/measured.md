---
when: phase=port|fix, mode=app
level: should
check: rwa prove
evidence: packs/flutter-to-compose/proof/PORT-LOG.md
---
# Flutter to Compose: measured on the emulator

What Flutter paints and Compose has to reproduce, found on the hosted pixel_6 emulator (API 34, 2.625 px/dp) with Flutter 3.50.3 and
Compose BOM 2024.12.01. Each rule names the branch run of `android-proof.yml` that showed it; the code is in
`examples/streaks/app/src/main/kotlin/dev/rewriteanything/streaks/` (`Widgets.kt`, `Theme.kt`, `Screens.kt`).

## Layout

| id | Flutter | Compose | Why |
|---|---|---|---|
| layout.01 | `Padding(EdgeInsets.symmetric(horizontal: 20))` and `SizedBox(height: 10)` between list items: fractional offsets (52.5 px, 26.25 px) | floor the start and top, ceil the end and bottom (`flutterPadding`); place list items at the rounded sum of sizes and fractional gaps (`flutterSpacedBy`) | Compose rounds every padding half up, so content after a 20 dp padding sat 1 px right and below and the list drifted 1 px per item (runs 51524942501, 51528022118). Check each screen: the detail page of Streaks was better with plain padding. |
| layout.03 | a child placed at a fractional offset (a `Wrap` run starting at 20 dp = 52.5 px; a 37.7 dp chip centred in a 48 dp target at 13.52 px) | place it at the floored or rounded pixel and draw it shifted by the remainder with `graphicsLayer { translationX/Y }` (`FlutterWrap` in `Widgets.kt`) | Compose places on whole pixels, so every outline and its anti-aliasing landed 1 px off (runs 51550319155, 51554647879; the sheet went from 98.45 % to 98.98 %, run 51557511847). |
| layout.02 | a row whose height is the sum of paddings and children (`EdgeInsets.all(12)` around a 48 dp box) | pin the height (`Modifier.height(72.dp)`) and centre the content | Each rounded padding adds up: 12 + 48 + 12 dp came out 190 px instead of 189 (run 51521734652). |

## Text

| id | Flutter | Compose | Why |
|---|---|---|---|
| text.01 | Skia text: glyphs at fractional advances, no hinting | `TextStyle(textMotion = TextMotion.Animated)` | The default `TextMotion.Static` rounds each advance to whole pixels; a 20-character line drifted 2 to 3 px (run 51528022118 against 51530238660). |
| text.02 | M3 text roles with `height` and `leadingDistribution: even` | `lineHeight` with `LineHeightStyle(Center, Trim.None)` and `includeFontPadding = false`, then shift the glyphs per role: headlineMedium +1.14 dp, titleMedium −0.76 dp, labelMedium +0.76 dp, bodyLarge −0.76 dp, other roles 0 (**calibrated** at 2.625 px/dp, runs 51530238660 and 51552627640) | Compose rounds the line height and the leading split to whole pixels; the same text's glyph tops differed by up to 3 px. |

## Accessibility

| id | Flutter | Compose | Why |
|---|---|---|---|
| a11y.01 | `Card(child: InkWell(...))` or `Semantics` on a card: one node over the whole card, its texts joined with `\n`, the controls inside merged | `clearAndSetSemantics { contentDescription = ... }` on the whole card; a titled card that keeps its own controls takes `semantics { contentDescription }` without clearing | A label on the text column alone was 54 dp narrower than Flutter's node and failed the frame check (run 51521734652). |

## Input

| id | Flutter | Compose | Why |
|---|---|---|---|
| input.01 | an autofocused `TextField` on the emulator: no IME (the hardware keyboard is on) | in the proof build, hide the software keyboard repeatedly for the first two seconds after focus | One `hide()` can run before the focus asks for the IME; the IME bar then moves the sheet and the navigation bar (run 51528022118). |

## Widgets

| id | Flutter | Compose | Why |
|---|---|---|---|
| widgets.01 | `ChoiceChip` with an avatar: 37.7 dp high in a 48 dp target, padding 8.7 and 16.7 dp, a 20.2 dp avatar, 8 dp gap | layout slot = those parts + the label's measured line width + 0.4 dp (**calibrated** on the original's element frames, run 51543988532); the painted chip 1.2 dp wider than its slot, overflowing it evenly (**calibrated** on the outlines, runs 51532175591 and 51546281726) | Rounding each part made chips 1 to 2 px narrower. The element frame is the slot and the outline is the painted chip; they differ, so each is calibrated on its own. |
