# Proof

The proof of this pack is pre-registered in [PREREG.md](PREREG.md): ionic-team/ionic-conference-app (Ionic Angular 9.1,
Capacitor 8.7, MIT) against its Expo SDK 58 port ([`examples/ionic-conference-expo`](../../../examples/ionic-conference-expo))
on the hosted Android emulator. How the port got here, run by run: [PORT-LOG.md](PORT-LOG.md).

Status: experimental until the report is reproduced in this project's CI. See
[the style guide](https://github.com/farisbasha/rewrite-anything/blob/main/docs/packs/STYLE.md) for what each status needs.

## Result

Iteration 5 of the port (PORT-LOG 18), judged with `main` at `71c5fbc2` (PREREG amendment 2): GitHub runs
[50702720416](https://github.com/farisbasha/rewrite-anything/actions/runs/50702720416) (light, its report is
[`proof-report.v0.json`](proof-report.v0.json)) and [50702729311](https://github.com/farisbasha/rewrite-anything/actions/runs/50702729311)
(dark), branch `ionic-expo/port` at `2ed3c9cd`, hosted emulator API 34. **This is an emulator capture, not a phone.**

| Screen | Light | Dark | Elements matched (of the original's), within 2 pt | What differs |
|---|---|---|---|---|
| tutorial | fail 82.45 % | fail 92.87 % | 4 of 4, 4 | text (advances, pitch); slide image about 1.5 px larger in the original (open) |
| schedule | fail 91.09 % | fail 92.69 % | 39 of 42, 39 | text (advances, sizes); the row behind the tab bar |
| schedule-filter | fail 93.16 % | fail 95.02 % | 18 of 18, 17 | text (advances; 20px and 14px sizes) |
| menu | fail 94.71 % | close 96.69 % | 24 of 24, 24 | text (advances, 14px headers) |
| session | fail 89.92 % | fail 90.97 % | 18 of 18, 18 | text (advances, pitch) |
| speakers | fail 86.6 % | fail 84.86 % | 36 of 39, 35 | text (advances); avatars (open); the row behind the tab bar |
| speaker | close 97.56 % | close 97.87 % | 17 of 17, 16 | text (advances, pitch) |
| about | fail 90.34 % | fail 90.81 % | 18 of 18, 18 | text (advances, pitch); header photo (open) |
| login | pass 99 % | pass 99.08 % | 6 of 6, 6 | - |
| signup | pass 99.42 % | pass 98.81 % | 5 of 5, 5 | - |
| support | pass 99.26 % | pass 99.08 % | 6 of 6, 6 | - |
| account | pass 99.54 % | pass 99.78 % | 10 of 10, 10 | - |

**8 of 24 screens pass** (login, signup, support and account in both appearances; the line is 98.5 % ink), and **6 of 38**
flow checkpoints. Every failing screen fails on text ink, from the known differences below (glyph advances, whole-pixel
font sizes, line pitch), plus the open image items and the tab-bar rows. Elements: the only misses are the rows behind
the tab bar, and the few boxes more than 2 pt off are text boxes whose width follows the glyphs ("Filter Sessions" 2.2 pt and
"Visit GitHub profile" 2.3 pt, both accepted by the text-box rule) or a row cut by the tab bar ("Eva Eagle").

The original against itself on the hosted emulator, as registered (runs 50427949035 light, 50427956876 dark):
12 of 12 screens pass in both appearances (noise floor of 5 captures: 100 % ink, 0 px, except one photo drawn twice), and
19 of 19 flow checkpoints in both.

Planted defects ([DEFECTS.md](DEFECTS.md), run 50710696272, light): **3 of 4 judged defects caught** (the four on screens the
faithful port passes; d16, the user name in bold, missed). The other 14 sit on screens the faithful port already fails and are not
judged; three of them (d05, d10, d12) score caught on the faithful build too and are reported as not evidence.

Ledger run [50745238898](https://github.com/farisbasha/rewrite-anything/actions/runs/50745238898) (`main` at `9bae036a`,
the same port, light, recorded on the `proofs` branch): **fail**, 4 of 12 screens pass (the same screens and scores as
iteration 5 light) and 2 of 19 flow checkpoints; about-popover stopped on the port before its second checkpoint once
(PORT-LOG 20). The pack stays experimental.

Open items (PORT-LOG 19, 20): the tutorial, About and speakers photos (a layout viewport about 0.6 CSS px wider than the
window fits the tutorial image, not shown from source); the error texts' 16 dp boxes; whether TalkBack announces a
field's label through `accessibilityLabelledBy` (not checked on a device); the about-popover stop in the ledger run.

## Known differences

- Glyph advances. Chromium lays WebView text out at fractional advances (subpixel positioning); React Native's text
  paint is `TextPaint(ANTI_ALIAS_FLAG)` only (`TextLayoutManager.kt`, 0.88: `updateTextPaint` sets no subpixel or linear
  flag), so Android rounds each glyph advance to a whole pixel and words drift up to 3 px along a line. Evidence: one
  session line in Roboto (Android 14 `hmtx`) at 42 px; fractional advances predict the original's word starts (193.7,
  277.6, 492.5, 570.9, 672.2 px; ink at 192, 278, 492, 571, 673), rounded advances the port's (193, 277, 491, 569, 670;
  ink at 191, 277, 490, 569, 670). No React Native style reaches the paint flags, and the pack keeps stock `Text` rather
  than a native text view added only to match Chrome. The text-heavy screens it caps stay failing: no waiver, no
  threshold change.

- Font sizes in whole device pixels. React Native rounds every font size up to a whole pixel
  (`TextAttributes.effectiveFontSize`, 0.88: `ceil(toPixelFromSP(fontSize))`); Chromium draws the exact size. At the
  emulator's 2.625 density 16px is 42 px in both, but 12px (error texts, stacked labels) is 31.5 px in the original and
  32 px in the port, so every glyph is about 1.6 % wider: "Username is required" is 111.6 dp of ink in the original and
  114.3 in the port (login-required, frames off by up to 3.1 pt). Not reachable from a style: any fontSize lands on 31 or
  32 px.
- Line pitch of multi-line text with a fractional line height. Blink keeps the line height in LayoutUnits (1/64 px,
  `CalculateLeadingSpace`, line_utils.cc), so a 20.8px line on the About page is 54.6 device px per line; React Native's
  `CustomLineHeightSpan` uses one whole-pixel height (55 px) for every line of a paragraph, so each line drifts by about
  0.4 px: 5 px by the tenth line of the About paragraph (iteration 5). The first line is placed as Blink places it
  (`lineMetrics`, ui/core.js).

- Rows behind the tab bar. The schedule and speakers use `ion-content fullscreen`: the scroll element runs under the tab
  bar, and the WebView exposes a row the bar covers with its whole box. An Android view's accessibility bounds are
  clipped to every ancestor, so the port would need a full-height tab scene, which the dump (child order sorted by
  location, no drawing order) then reports ahead of the bar, and the bar's tabs are dropped as covered. The port keeps
  the bar in flow; the covered row is missing from the port's elements on those two screens.

## Not covered

- Everything listed under "Not compared" in PREREG.md: the map, the production web build, scrolling, swipes, search, the
  date popover and location select, toasts and alerts, external links, transitions, other languages, RTL, font scale,
  rotation, tablets, iOS, a physical phone.
