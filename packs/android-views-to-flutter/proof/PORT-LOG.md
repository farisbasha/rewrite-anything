# Port log: android-views-to-flutter

The port log of the sample is [examples/minimal-todo-flutter/PORT-LOG.md](../../../examples/minimal-todo-flutter/PORT-LOG.md): every
finding with its run, in order. This file gives the checker its sections.

## What I read

- The original (avjinder/Minimal-Todo at 83bf4c6f): its layouts, styles, colours, strings and the Java of every screen.
- The libraries at the original's versions: AppCompat 23.1.0, Design 23.1.0, MaterialDateTimePicker 1.5.1, MaterialSpinner 1.1.0,
  TextDrawable; the platform resources of API 35; Skia's shadow code (SkDrawShadowInfo.h, drawFastShadow, ShadowRRectOp).
- The Compose port of the same original and its pack; the Streakly Flutter port and the expo-to-flutter pack.

## Log

- Launch 1 (run 50661620383): every bitmap a third of its size: the density was read before Flutter's first frame. screens.04.
- Launch 2: no keyboard bar on the forms: Flutter's implicit keyboard request is ignored with a hardware keyboard. screens.03.
- Launch 2: the e-mail link of About not underlined (autoLink). text.06.
- Iteration 1 (runs 50664556979 / 50664567956): EditText nodes merged into their TextInputLayout's. widgets.08.
- Iteration 1: the menu's nodes are the title TextViews inside 16 dp padding. widgets.05.
- Iteration 1: MaterialSpinner's selected view inside the spinner's padding. widgets.11.
- Iteration 1: the popup's shadow band 16 dp low with Flutter's directional light. widgets.12.

## Turned into rules

- screens.03, screens.04, text.06, widgets.05, widgets.08, widgets.11, widgets.12 (entries above, in order)

## Not turned into rules

- none yet
