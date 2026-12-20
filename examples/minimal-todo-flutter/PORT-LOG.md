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

## Turned into rules

- screens.04: from entry 1
- screens.03: from entry 2
- text.06: from entry 3

## Not turned into rules

- none yet
