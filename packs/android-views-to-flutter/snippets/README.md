# Snippets

Copy these into the Flutter app (they are the sample port's own files, `examples/minimal-todo-flutter`):

| File | Use it for | Rules |
|---|---|---|
| `px.dart` | Android's pixel rounding of dimensions | layout.01 |
| `linear.dart` | `Linear`, `LP`, `FloorCenter`: LinearLayout and gravity in whole pixels | layout.02 to layout.05 |
| `view_text.dart` | `ViewText`: TextView text measured by Android, drawn by Flutter; `paintGlyphs` for canvas text | text.01 to text.09 |
| `drawables.dart` | density-scaled bitmaps, 9-patches drawn scaled at draw time (stretch, padding, optical bounds), vector path data | widgets.03, widgets.04 |
| `shadow.dart` | `ElevationShadow`: Android's point-light elevation shadow (approximate) | widgets.12 |
| `dates.dart` | `SimpleDateFormat` patterns | screens.06 |
| `MainActivity.kt` | the channel (density, files, the original's preferences, keyboard calls, `layoutText`, `measureRun`) and a window that is not edge to edge | layout.06, screens.02 to screens.05 |
| `build.sh` | the Flutter Release build with a planted-defect switch (`RWA_DEFECT`, a Dart define) | |
