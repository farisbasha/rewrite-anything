---
when: phase=port|fix, mode=app, area=layout
level: must
check: rwa prove
evidence: examples/minimal-todo-flutter/lib/linear.dart
---
# Android Views to Flutter: layout

A View works in whole device pixels and divides with integer division; Flutter's `Column`, `Row`, `Center` and `Padding` keep
fractional logical pixels. At 2.625 px per dp (420 dpi) almost every dp value is fractional, so port layouts with `Linear`, `LP`
and `FloorCenter` (`snippets/linear.dart`): LinearLayout's arithmetic in pixels, each result handed to Flutter as px / dpr.

| id | Android Views | Flutter | Why |
|---|---|---|---|
| layout.01 | a size, margin or padding in dp from XML | `pxSize(dp)` = (int)(dp x density + 0.5) as px / dpr (`snippets/px.dart`); InsetDrawable insets and offsets `pxOffset` (truncated) | `getDimensionPixelSize` and `getDimensionPixelOffset`; `16.0` logical px is 42 device px, `4.0` is 10.5 and blurs |
| layout.02 | `LinearLayout` with `layout_weight` and `0dp` | `Linear` + `LP(weight:)`: unweighted children first, then each share (int)(weight x delta / weightSum), the rest carried on | `LinearLayout.measureVertical`; source-derived: `RenderFlex` hands out `flex` shares as fractional logical pixels, which land between device pixels; LinearLayout truncates each share and carries the rest |
| layout.03 | `gravity="center"` / `center_vertical` / `layout_gravity` | `G.center` in `Linear`, `FloorCenter` for one child: (space - child) / 2, integer division | source-derived: `Alignment.center` computes (space - child) / 2 in doubles, a half pixel when the leftover is odd; a View divides integers |
| layout.04 | `layout_margin` on a weighted child | `LP(margin:)`: margins come off before the weights are shared | LinearLayout shares only what is left after margins; padding inside the share is not the same |
| layout.05 | a horizontal LinearLayout (`baselineAligned` defaults to true) | `Linear` aligns children by their first baseline when their gravity is top; `ViewText` reports its baseline | "@" between the date and time fields sits on their text baseline |
| layout.06 | an Activity's window: below an opaque status bar | do not go edge to edge: `setDecorFitsSystemWindows(true)`, system UI flags 0, after `FlutterActivity` re-applies its own in `onPostResume` | FlutterActivity lays out under the status bar by default; the content root then starts at y 0 and the `rwa-settle-insets` flow tag never settles |
| layout.07 | weights sharing the window height of a form (`adjustResize`) | lay out in the height left above the keyboard (`MediaQuery.viewInsets`) | the forced keyboard's bar (47 dp with a hardware keyboard) shrinks the weighted panel |
| layout.08 | `CoordinatorLayout` `layout_anchor` + `layout_anchorGravity="bottom|right"` | measure the anchor's bottom after layout, place the FAB's centre on it, its right edge at the margin | the send FAB of the form sits on the panel's bottom edge |
| layout.09 | a theme set after `setContentView` (`setTheme` in a fragment) | draw the window in the manifest's theme; only views coloured in code follow the setting | the form stays dark in light mode in the original; port the bug |
| layout.10 | the window's background (`android:windowBackground` of the application or activity theme) | the same colour in the overlay's `LaunchTheme` and `NormalTheme` | it shows wherever the content does not reach: under a form the keyboard has resized, during a launch; Flutter's template is white |
