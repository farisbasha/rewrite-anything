---
when: phase=port|fix, mode=app, area=text
level: must
check: rwa prove
evidence: examples/minimal-todo-flutter/PORT-LOG.md
---
# Android Views to Flutter: text

A `TextView` and a Flutter `Text` use the same Roboto, but not the same layout: a TextView's paint has only `ANTI_ALIAS_FLAG`, so its
glyph advances are the font's hinted ones at that pixel size and every glyph sits on a whole pixel; Flutter's paragraph (SkParagraph) uses
subpixel positions and unhinted advances. Over a line the two place glyphs pixels apart: "Mar 14, 2030  6:30 PM" at 12 sp is
314 px wide in the original and 309 px with linear (unhinted) advances (measured in `examples/minimal-todo-compose/PORT-LOG.md`,
"Text advance widths"). Draw every TextView, EditText and Button text with `ViewText`
(`snippets/view_text.dart`): Android measures (`layoutText` in `snippets/MainActivity.kt`), Flutter draws each glyph at those
positions. Measured on Minimal-Todo (Support Library 23.1, targetSdk 23) and a Flutter 3.50.3 port, API 34 emulator, pixel_2.

| id | Android Views | Flutter | Why |
|---|---|---|---|
| text.01 | `android:textSize="16sp"` from XML or a style | `textPx(sp, dpr)`: sp x density rounded to whole pixels, then / dpr | `TextView` reads XML sizes with `getDimensionPixelSize`; Flutter keeps `16 * 2.625 = 42` but `14 * 2.625 = 36.75` px. Planted defect d11 |
| text.02 | a TextView's line breaks, line boxes, baseline and glyph x | ask `layoutText` (StaticLayout with the TextView's settings: includePad, spacing (0, 1), HIGH_QUALITY, no hyphenation, no fallback line spacing below targetSdk 28), draw each glyph with `paintGlyphs` at `round(x)` | Flutter's own `Text` measures with other advances (see the intro); the platform may give numbers, never pixels (PREREG) |
| text.03 | the glyph's vertical position | the Flutter paragraph's baseline rounded the way SkParagraph draws it, `floor(alphabeticBaseline + 0.5)`, put on the layout's integer baseline | without the rounding a glyph lands half a pixel off (expo-to-flutter text-and-fonts, "Baseline") |
| text.04 | `gravity` (vertical) in a taller box | offset from the FINAL box height, integer division for center; none when the text is taller; an EditText with bottom gravity scrolls to its last line and clips | `TextView.getVerticalOffset`, `bringTextIntoView` |
| text.05 | `Canvas.drawText` in a library view (`Paint.Align.CENTER`, fake bold) | `measureRun` for the run's width and advances; start at `x - width / 2`; fake bold = a second, stroked pass of `size * (1/24 .. 1/32)` | MaterialDateTimePicker's month view and TextDrawable's letter draw on a canvas, not with a TextView |
| text.06 | `android:autoLink` (a `URLSpan`) | underline rect from the line's left to its right, top at baseline + `Paint.getUnderlinePosition`, `getUnderlineThickness` high | `TextLine.drawStroke`; the e-mail of About is underlined in the original |
| text.07 | a library's bundled font (`TypefaceHelper.get(ctx, "Roboto-Medium")`) | ship the font as a Flutter font family and measure with the same file (`asset:` in `layoutText`) | the system's `sans-serif-medium` and the library's file are different fonts |
| text.08 | a focused EditText's caret | draw it yourself: 2 dp (truncated px) wide, the last line's top to bottom, at `max(0.5, x - 0.5)` truncated, visible while `(now - focus) % 1000 < 500`, redrawn every 500 ms, none while another window (a dialog) has focus | `Editor` draws the caret; Flutter's cursor has its own size, blink and position |
| text.09 | `textAllCaps` | upper-case the string before measuring; the accessibility label stays the visible text | the AllCaps transformation changes what is measured and drawn |
