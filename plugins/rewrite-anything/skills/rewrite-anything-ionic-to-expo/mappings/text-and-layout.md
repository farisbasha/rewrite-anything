---
when: phase=port|fix, mode=app
level: should
check: review
evidence: packs/ionic-to-expo/proof/PORT-LOG.md entries 11 to 18 (runs 50687142528 to 50702729311) and the Blink, React Native and Ionic sources named on each row
---
# Ionic (Angular) to Expo (React Native): text, borders and layout

Blink draws Ionic's CSS; React Native has to land on the same device pixels. Rows are **calibrated** on the API 34
emulator (density 2.625) with Expo SDK 58 (React Native 0.88) against Ionic 9.1 md in the system WebView.

| id | Ionic (CSS in Blink) | Expo (React Native) | Why |
|---|---|---|---|
| css.01 | A border of `w` px is `floor(w × dpr)` device px, at least 1 (`StyleBuilderConverter` ClampLineWidth) | `borderWidth: max(1, floor(w × dpr)) / dpr` (`cssBorder`, ui/core.js) | RN rounds 1 dp to 3 device px at 2.625; Blink draws 2, and every row below a list line moves by a pixel. |
| css.02 | Adjacent vertical margins collapse (CSS 2.2 8.3.1): a heading's bottom margin and the list's top margin give the larger one | Drop the smaller margin on one side | Yoga adds both. |
| css.03 | Angular drops whitespace between elements (`preserveWhitespaces` is false by default) | No `' '` text between inline chips or buttons | A space text is a glyph's width wider and adds a node. |
| text.01 | `line-height: normal` is `round(ascent) + round(descent)` in device px (Roboto hhea 1900/500) | Set that as `lineHeight` | RN's default line box is taller. |
| text.02 | A set line height stays in 1/64 px and the baseline is `ascent + floor(half-leading)` (`CalculateLeadingSpace`, line_utils.cc) | Shift the text by the difference to RN's `ceil` line height and `ceil(leading / 2)` (`lineMetrics`) | RN's `CustomLineHeightSpan` puts the half-leading on the other side of the pixel. |
| text.03 | Lines break greedily | `textBreakStrategy: 'simple'` | Android's default (high quality) breaks paragraphs elsewhere. |
| text.04 | Glyphs at fractional advances, the exact font size, and a line pitch in 1/64 px | Stock `Text` rounds each advance, rounds the font size up to a whole pixel (`TextAttributes.effectiveFontSize`) and uses one whole-pixel line height per paragraph | Not reachable from a style: expect text ink below the line on text-heavy screens (proof/README, Known differences). Do not add a native text view only to match Chrome. |
| layout.01 | `ion-toolbar` adds `.buttons-last-slot` (4px end margin) once, in `componentWillLoad` (toolbar.tsx) | No end margin on buttons rendered later (inside an `@if` waiting for data) | Run 50697347074: the speaker's buttons 3 dp off. |
| layout.02 | `ion-select` has `min-height: 44px` and is centred in the 48px item | `minHeight: 44, alignSelf: 'center'` | Stretching makes the row 4px taller. |
| layout.03 | `ion-tab-bar` is beside the outlet; `ion-content fullscreen` scrolls under it | Keep the tab bar in flow | A full-height tab scene makes the dump list it before the bar, and the judge drops the bar as covered (run 50697347074). The covered row is then missing: a known difference. |
| layout.04 | With the soft keyboard up the WebView ends at the IME's top (Capacitor `SystemBars.java` pads the decor view) | Pad the app's bottom by the `keyboardDidShow` height | RN's height is the IME inset minus the bars'. |
| icon.01 | `.ionicon { fill: currentColor; stroke: currentColor }` | Give every SVG shape the icon colour | A filled shape with no fill draws black. |
