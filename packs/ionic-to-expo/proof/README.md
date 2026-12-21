# Proof

The proof of this pack is pre-registered in [PREREG.md](PREREG.md): ionic-team/ionic-conference-app (Ionic Angular 9.1,
Capacitor 8.7, MIT) against its Expo SDK 58 port on the hosted Android emulator. No report yet: the port is the next pull
request.

Status: experimental until the report is reproduced in this project's CI. See
[the style guide](https://github.com/farisbasha/rewrite-anything/blob/main/docs/packs/STYLE.md) for what each status needs.

## Result

None yet. The original against itself on the hosted emulator, as registered (runs 50427949035 light, 50427956876 dark):
12 of 12 screens pass in both appearances (noise floor of 5 captures: 100 % ink, 0 px, except one photo drawn twice), and
19 of 19 flow checkpoints in both.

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
