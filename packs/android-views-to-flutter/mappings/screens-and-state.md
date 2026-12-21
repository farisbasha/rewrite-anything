---
when: phase=plan|scaffold|port, mode=app, area=navigation|state|storage
level: must
check: review
evidence: examples/minimal-todo-flutter/lib/main.dart
---
# Android Views to Flutter: screens and state

| id | Android Views | Flutter | Why |
|---|---|---|---|
| screens.01 | several Activities started with Intent extras | one `MaterialApp`, a route per Activity; the proof's `--es RwaRoute <route>` read in `getInitialRoute`; a deep-linked screen opens alone, as the route hook starts its Activity alone | the original's back stack differs per entry point; the proof opens each screen as the hook does |
| screens.02 | `SharedPreferences` (the app's own file names and keys) | read and write the original's files through a small channel (`prefs*` in `snippets/MainActivity.kt`) | Flutter's shared_preferences plugin keeps `FlutterSharedPreferences` with `flutter.` keys: the same seed would not reach it |
| screens.03 | `imm.toggleSoftInput(SHOW_FORCED)` in `onViewCreated`, `hideSoftInputFromWindow` before a dialog | make the same calls at the same moments: the toggle once the window has input focus (wait for it on a cold start) and only when no keyboard is shown | Flutter's text input asks with `showSoftInput(view, 0)`, which a hardware keyboard ignores; a toggle from an unfocused window is dropped; the window size follows the keyboard |
| screens.04 | resources read at the device's density | read `DisplayMetrics.density` over the channel before loading bitmaps or computing pixels | the view's `devicePixelRatio` can be 1.0 before Flutter's first frame: every bitmap came out a third of its size |
| screens.05 | files in `getFilesDir()` (`todoitems.json`) | the same file through the channel's `filesDir`, the original's JSON keys | one fixture seeds both apps with `run-as` |
| screens.06 | `java.text.SimpleDateFormat` patterns (`MMM d, yyyy  h:mm a`, `d MMM, yyyy`) | the same patterns, English names, the device's time zone (`snippets/dates.dart`); `is24HourFormat` over the channel | the original picks 12- or 24-hour patterns from the system setting |
| screens.07 | `AlarmManager` reminders and their notification | not ported in the sample; a port needs a plugin or a channel and its own proof | no proof covers alarms or notifications (PREREG, "Not covered") |
