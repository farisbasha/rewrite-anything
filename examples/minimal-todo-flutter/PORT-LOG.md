# Port log: Minimal-Todo, Android Views to Flutter

Written while porting. Each entry: what happened, the evidence, what changed. Run ids are GitHub Actions runs of `android-proof.yml`
(hosted emulator, API 34, pixel_2). Rule ids are those of `packs/android-views-to-flutter`.

## What I read

- The original at `83bf4c6f`: every layout of `res/layout`, `values/styles.xml`, `values/colors.xml`, `values/strings.xml`,
  `MainFragment.java` (row binding, themes), `AddToDoFragment.java` (form, keyboard calls, date formats, the picker), the route hook
  patch of the Compose proof.
- Library sources at the versions the original uses: AppCompat 23.1.0 (`Toolbar`, `SwitchCompat`, `res/values`), Design 23.1.0
  (`TextInputLayout`), MaterialDateTimePicker 1.5.1 (`DatePickerDialog`, `MonthView`, `SimpleMonthView`, `Utils`, its layouts and
  `values-w270dp-h560dp`), the platform resources of API 35 (`themes_material.xml`, `hint_foreground_material_dark.xml`, `colors_material.xml`).
- The Compose port of the same original (`examples/minimal-todo-compose`) and its rules (`packs/android-views-to-compose`), the
  Flutter port of Streakly (`examples/streakly-flutter`) and its rules (`packs/expo-to-flutter`).

## Log

### Launch check (contrib.pack-app.05): the port alone, before the registered run

The port is opened on every registered route with `launch.config.json`, whose "original" is the port itself (`launch-original.sh`
builds it): nothing of the original is built or captured. Table: [LAUNCH.md](LAUNCH.md).

1. **Run 50661620383 (light): every route opens, but every bitmap is a third of its size** and some boxes are too small. Cause:
   `main()` read `devicePixelRatio` from the view before Flutter's first frame, when it is still 1.0, so the drawables were
   decoded for density 1 and every `pxSize` was computed with it. Text was right (it reads `MediaQuery`). Fix: the density comes
   from the platform (`DisplayMetrics.density`, channel `density`) before anything is loaded. Rule screens.04.
2. **The keyboard bar of the forms is missing** in run 50661620383 (add, edit): the original forces the soft keyboard in
   `onViewCreated` (`toggleSoftInput(SHOW_FORCED)`); with the emulator's hardware keyboard only Android's keyboard bar shows, and it
   resizes the window. Flutter's text input asks for the keyboard with `showSoftInput(view, 0)` when the field takes focus, which
   showed nothing here. Fix: the port makes the original's call after the title takes focus, and only when the keyboard is not
   shown (a second toggle would close it). Rule screens.03.
3. **The e-mail address on About is underlined in the original** (`android:autoLink="email"` makes a `URLSpan`), which the first
   version did not draw. Fix: `ViewText(underline: true)` draws `TextLine.drawStroke`'s rect at the baseline plus
   `Paint.getUnderlinePosition`, `getUnderlineThickness` high. Rule text.06.

## First complete run (kept as it is, before any fix)

Runs 50664556979 (light) and 50664567956 (dark), commit 67b4118c, noise floor of the original 100 % / 0 px / 0 dp on all 8 screens.
**Light: 4 of 8 screens, 7 of 12 judgeable checkpoints. Dark: 4 of 8 screens, 6 of 12.** (edit-date 04 is reported, not judged: it
passed in both.)

| Screen | Light (ink %, largest cluster px², frames, worst) | Dark |
|---|---|---|
| list | pass 99.94, 0, 11/11, 0 dp | pass 99.88, 0, 11/11, 0 dp |
| menu | fail 95.66, 2854, 2/2, 32 dp | fail 99.75, 0 (flat surface), 2/2, 32 dp |
| add | fail 34.83, 65307, 3/5, 17.9 dp | fail 35.02, 65307, 3/5, 17.9 dp |
| edit | fail 37.04, 65307, 9/11, 64 dp | fail 37.19, 65307, 9/11, 64 dp |
| date | pass 98.85, 27, 39/39, 0 dp | pass 98.97, 27, 39/39, 0 dp |
| settings | pass 99.98, 0, 4/4, 0 dp | pass 99.97, 0, 4/4, 0 dp |
| about | pass 99.67, 0, 7/7, 0 dp | pass 99.67, 5, 7/7, 0 dp |
| reminder | close 98.46, 0, 5/5, 48 dp | close 98.34, 0, 5/5, 48 dp |

Checkpoints, light / dark: about 01 pass / pass, 02 pass / pass; add 01 pass / pass, 02 fail 68.89 / 68.88, 03 fail 72.42 / 72.41;
edit-date 01 fail 71.55 / 71.54, 02 pass 98.90 / fail 94.69, 03 fail 98.23 / 98.18, (04 99.93 / 99.87, not judged); settings 01 fail
95.66 / 99.59, 02 to 04 pass.

### Iteration 1 (causes read from the frame tables, the diff images and the sources)

4. **The forms are measured in the wrong window height.** The original's add and edit screens show the keyboard's bar (the down
   arrow and the switcher in the navigation bar) and are laid out above it; the port showed none (cluster 1078 x 61 px at the
   bottom, every row below the panel 17.9 to 32 dp low). Flutter's text input shows the keyboard with `showSoftInput(view, 0)`,
   which a hardware keyboard keeps hidden; the original forces it. The launch fix (a toggle when no keyboard is shown) still saw
   none. Fix: `showSoftInput(focused view, SHOW_FORCED)` after Flutter's text input has attached (a post-frame callback), not a
   toggle. Rule screens.03.
5. **"Title" and "Description" missing, the field's text 64 dp off**: the EditText's node merged into the TextInputLayout's
   (`Semantics(container: true)` around the layout only), so the layout's node carried the text and the hint was gone. Fix: the
   EditText is its own container node. Rule widgets.08.
6. **Menu items 32 dp off**: the original's node is the item's title TextView, inside the ListMenuItemView's 16 dp padding
   (164.2 dp wide); the port labelled the 196 dp row. Rule widgets.05.
7. **"10 Minutes" 48 dp too wide**: MaterialSpinner lays its selected view out inside the spinner background's paddingEnd (48 dp);
   the port padded the TextView instead. Rule widgets.11.
8. **The popup's shadow is a band 16 dp below it in the port** (light menu: cluster 2854 px², 418 x 7 px, under the popup):
   `Material(elevation:)` lights from a fixed direction above at 45 degrees with spot alpha 0.25; Android lights from a point at the
   display's top centre, 500 dp high, radius 800 dp, spot 0.19 (`dimens.xml` light_y / light_z / light_radius, ThreadedRenderer).
   Fix: `shadow.dart` computes Android's ambient and spot shadow pixel by pixel with Skia's formulas (SkDrawShadowInfo.h,
   drawFastShadow, ShadowRRectOp's falloff) and Flutter draws the image; FAB, popup and dialog use it. Rule widgets.12.

### Iteration 2 (runs 50669401634 light / 50669411524 dark): 5 of 8 screens each

menu passes (99.66 / 99.87, 0 dp) with Android's shadow, list, date, settings, about still pass. add and edit still fail on the
missing keyboard bar; reminder close (98.46 / 98.34). Checkpoints 8 of 13 each (settings 01 passes now).

9. **The send FAB sat 30 px above the panel's edge under the picker**: its position came from a post-frame measurement of the panel,
   one layout late when the window grew (the keyboard hid before the picker). Fix: the anchor is a render object laid out after the
   panel in the same pass (CoordinatorLayout's anchor). Rule layout.08.
10. **The send icon was 18 dp in the port, 24 dp in the original**: design 23.1's FloatingActionButton pads its image to a 24 dp
    content box (`design_fab_content_size`, `mContentPadding`) and the ImageView's default FIT_CENTER scales the 18 dp bitmap up.
    Rule widgets.13.
11. **Reminder's row 1 px high**: MaterialSpinner 1.1.0 adds its spacings as separate `getDimensionPixelSize` values (4, 12 and
    8 dp: 11 + 32 + 21 = 64 px, not 24 dp = 63 px) and the Snooze TextView is baseline-aligned to it; its line and arrow use
    `Math.round(dp * density)`. Rule widgets.11.
12. **"Description" 20 dp off at edit-date 03**: the TextInputLayout's paddingTop is inside its own accessibility box. Rule widgets.08.

### Iteration 3 (runs 50672383455 light / 50672394149 dark): 6 of 8 screens each

reminder passes (99.97 / 99.97). Remaining: add and edit (no keyboard bar on a cold start); flows add 02-03 and edit-date 01 (the
same); edit-date 03 close (Description, fixed in entry 12 after this run). edit-date 04 (not judged) failed in both: the original
landed without its system-bar inset there (its first row's text at y 69 dp instead of 90 dp), the state amendment 4 of the Compose
proof describes; the port settled. (An earlier version of this entry said the port kept the keyboard's bar; that was wrong.)

### Iteration 4: the keyboard on a cold start, read from a diagnostic build

13. **A diagnostic build** (run 50675301061, `RWA_DIAG`, removed after it; not a proof run) logged the keyboard's state every
    200 ms while the edit screen opened from the list, the picker opened and closed and the item was saved. Opened from the list
    (window focused), the forced show works: the keyboard's bar (126 px from the bottom, the navigation bar included) appears
    after 0.8 s, the picker's `hideSoftInputFromWindow` hides it, nothing shows it again, the save hides it. On a cold start the
    window has no input focus yet when the screen asks, and a toggle from an unfocused window is dropped: the port now waits for
    the window's focus (`OnWindowFocusChangeListener`) before it toggles. Rule screens.03.
14. **A white band above the keyboard's bar**: with the keyboard shown the system resizes the form's content to 1668 px (the
    bar and the navigation bar both taken off); what lies between shows the window's background. The original's window background
    is its application theme's (CustomStyle.DarkTheme, Theme.AppCompat: background_material_dark #303030); Flutter's template
    theme is white. Fix: the overlay's `LaunchTheme` and `NormalTheme` use the original's window background. Rule layout.10.

15. **The form's alarm icon a quarter too small** (part of edit-date 03's 13395 px² flat-surface finding, the same in iterations 2
    and 3): the port drew the ImageButton as FIT_CENTER, scaling the 63 px bitmap into the 48 px content box. Widget.ImageButton
    (the platform style AppCompat's ImageButton inherits) sets `scaleType center`: the bitmap keeps its size, offset by
    `Math.round((box - bitmap) / 2)`, unclipped. Rule widgets.04.
16. **The shadow's light was at the wrong height until now**: `Screen.load()` (the view's position on the screen) was never called,
    so iterations 2 and 3 used a view top of 0 instead of the status bar's 63 px. It is now read when the first shadow is drawn.

### Iteration 4 (runs 50676410276 light / 50676422291 dark): 6 of 8 screens; add and edit close, date failing

The keyboard's bar now shows on add and edit (ink 99.59 / 98.99 light), the flows' add 02-03 and edit-date 01 are close; date fails
(18.14 %) because the cold-started picker screen now shows the keyboard's bar the original does not show; settings 01, edit-date 02
(dark) and 04 (dark) pass.

17. **The EditText line's anti-aliased rows differ** (rows 750 and 753 of add: 73 / 51 against 60 / 65): Flutter's resize at decode
    (`instantiateImageCodec(targetWidth:)`) filters otherwise than BitmapFactory's density scaling, a canvas scaled to
    (int)(w x 420 / 480 + 0.5) px with a bilinear filter on premultiplied pixels. Fix: the port scales every bitmap that way itself.
    Rule widgets.03.
18. **The date screen shows the keyboard's bar** (cold start): the original's forced show (onViewCreated) runs before the posted
    click on the date field, whose hideKeyboard closes it. The port's show waits for the window's focus and so came after the hide.
    Fix: a hide cancels a show that is still waiting. Rule screens.03.
19. **"Dismiss" only in the port** (the picker screen): a dismissible Flutter barrier is an accessibility node labelled "Dismiss";
    the area around Android's dialog window is no node. Fix: the barrier is not dismissible; a full-screen tap target without
    semantics cancels the dialog, as `setCanceledOnTouchOutside` does. Rule widgets.06.
20. **A FAB-shaped shadow without its FAB** at the bottom right of the form in every flow checkpoint (13395 px² of edit-date 03's
    flat-surface finding): the shadow image was drawn at the absolute position it had been computed for. Fix: it is drawn relative
    to its view and only for a view of the same size. Rule widgets.12.

### Iteration 5 (run 50679341403 dark; the light run of that commit stayed queued): 5 of 8 screens

list, menu, settings, about and reminder pass; add and edit close (flat surface 2225 px² in "Description"); date fails (-204 %).
Flows: 8 of 13 checkpoints.

21. **Entry 17's fix changed nothing**: rows 750 and 753 still read 60 / 65 against the original's 73 / 51, and the focused title
    line's first row 110 against 189. Both lines sit about 0.3 px higher in the original, which no resampling of a prescaled bitmap
    gives. Cause: since API 28 Resources decode drawables with ImageDecoder, whose `computeDensity` leaves a 9-patch at its source
    density; NinePatchDrawable.draw scales the canvas by 420 / 480 about the bounds' top-left and draws the 480 dpi lattice into
    `Math.round(bounds / scale)`. Fix: the port draws its 9-patches the same way (size, padding and optical insets stay
    `Math.round` of the source values). Rule widgets.03.
22. **The picker in the top-left corner** (date and edit-date 02): entry 19's Stack gave the picker loose constraints, so its
    centring box shrank to the picker. Fix: the picker fills the Stack (`Positioned.fill`) and centres itself.
23. **The FAB-shaped shadow is still there** (entry 20's cause was wrong): it sits exactly where the list's FAB is (x 891-1038,
    y 1668-1815) and appears only in flows, after the list was on screen; a route opened straight from the launch has none, and
    Flutter's test renderer shows none after the same push. The list's route is offstage then, so how its shadow reaches the screen
    is not known. Tried: the list's FAB draws no shadow while another screen covers the list (iteration 6 shows whether that is it).

### Iteration 6 (runs 50682924193 dark / 50682936878 light): 6 of 8 screens each

list, menu, date, settings, about and reminder pass in both; add and edit close (flat surface 2225 px² around the FAB). Flows: dark
8 of 13, light 9 of 13 (edit-date 04, excluded, passed in light and failed in dark). The EditText lines now match the original
within 2 levels (entry 21 confirmed); the picker is centred (entry 22 confirmed). The FAB-shaped shadow is still there: the change
tried in entry 23 was not it and is taken out again.

24. **The FAB's shadow at the wrong place, the cause** (entries 20 and 23 were wrong): three diagnostic builds on a separate branch,
    not proof runs (50686584264: no FAB shadow at all, the stray shadows gone; 50689004580: shadows drawn red, the edit FAB's red
    shadow sat at the list FAB's place in the flow and about 30 px low on the add screen, hidden where the panel is; 50693206734:
    the shadow's paint logged) showed `Rect` printing as `Instance of 'Rect'` in a release build. The shadow cache keyed on
    `'$rect|...'`, so every rect of one elevation and radius shared the first image computed: the list FAB's in a flow, the FAB's
    position before the keyboard resized the form on the add screen. Fix: the key is built from the numbers. Rule widgets.12.

### Iteration 7 (runs 50694769135 light / 50694786441 dark, commit 9a7de3b7): 8 of 8 screens each

Every screen and every judgeable checkpoint passes in both appearances: light 12 of 12, dark 12 of 12 (edit-date 04, excluded, failed
in light with the original's first row at y 69 dp, the state without the system-bar inset, and passed in dark). No step failed.

## The counted runs (commit 9a7de3b7, the bar of PREREG.md)

| Run | Screens | Judgeable checkpoints | edit-date 04 (excluded) |
|---|---|---|---|
| first complete run (50664556979 / 50664567956) | 8 of 16 | 13 of 24 | passed / passed |
| 1 (50694769135 light / 50694786441 dark) | **16 of 16** | **24 of 24** | failed / passed (original at y 69 dp in light) |
| 2 (50697664937 light / 50701837583 dark) | **16 of 16** | **24 of 24** | failed / failed (original at y 69 dp in both) |

Both runs on the same commit, light and dark, original built by the committed script, noise floor of the original 100 % / 0 px² /
0 dp on every screen, no step failed on either app. Each time edit-date 04 failed, the original had landed without its system-bar
inset (its first row at y 69 dp, the port's at 93 dp, as in the Compose proof's A/A data); it is excluded by the same rule as there.

Planted defects: run 50701560135 (light, `defects=true`, commit 9a7de3b7), scored by `scripts/android-defects.mjs`: **14 of 14
caught**, against a prediction of 13 of 14. d14 (the barrier's dim) was predicted missed; its screen fails on a flat surface of
299940 px² in the wrong colour, and the pre-registered region (the whole screen) overlaps its solid clusters, so the rule scores it
caught. Table: `packs/android-views-to-flutter/proof/DEFECTS.md`.

## Turned into rules

- screens.04: from entry 1
- screens.03: from entry 2
- text.06: from entry 3
- screens.03: from entries 2 and 4
- widgets.08: from entry 5
- widgets.05: from entry 6
- widgets.11: from entry 7
- widgets.12: from entry 8
- layout.08: from entry 9
- widgets.13: from entry 10
- widgets.11: from entry 11
- widgets.08: from entry 12
- screens.03: from entry 13
- layout.10: from entry 14
- widgets.04: from entry 15
- widgets.03: from entry 17
- screens.03: from entry 18
- widgets.06: from entry 19
- widgets.12: from entry 20 (its cause was wrong; entry 24)
- widgets.03: from entry 21
- widgets.06: from entry 22
- widgets.12: from entry 24

## Not turned into rules

- entry 23: a change tried for a cause that was not it, taken out again (entry 24)
