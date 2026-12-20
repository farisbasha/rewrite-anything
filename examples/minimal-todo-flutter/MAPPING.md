# Minimal-Todo: Android Views original to Flutter

Original: [avjinder/Minimal-Todo](https://github.com/avjinder/Minimal-Todo) at `83bf4c6f56b808149481b0c4b5a88e8a2215e16b` (MIT, copy in
`LICENSE-original`). Java, XML layouts, AppCompat and Design Support Library 23.1, targetSdk 23. Port: one Flutter app (Flutter 3.50.3,
Dart 3.14, no pub.dev package), a small Android overlay (`android-overlay/`, one Kotlin file). Pre-registration: [PREREG.md](PREREG.md).
Every finding, with its run: [PORT-LOG.md](PORT-LOG.md). Rule ids are those of [`packs/android-views-to-flutter`](../../packs/android-views-to-flutter).

## What the original needs to be measured

The Compose proof's build of the original, reused unchanged: `examples/minimal-todo-compose/original/build-original.sh` and
`original.patch` (route hook, debuggable debug-signed Release, google-services plugin not applied, TextDrawable from its pinned
source, a pinned JDK 8). The seed (`examples/minimal-todo-compose/seed/seed.mjs`) writes the same files into both apps.

## Files

| Original | Port | Rules |
|---|---|---|
| `Main/MainActivity.java`, `MainFragment.java`, `fragment_main.xml`, `list_circle_try.xml`, `menu_main.xml` | `lib/screens/list.dart` (`ListScreen`, `ListRow`, `OverflowMenuRoute`) | widgets.01, widgets.02, widgets.05, layout.01, layout.02 |
| `AddToDo/AddToDoActivity.java`, `AddToDoFragment.java`, `fragment_add_to_do.xml`, `Utility/CustomTextInputLayout.java` | `lib/screens/edit.dart` (`EditScreen`, `TextInputLayout`, `EditTextBox`, `SwitchCompat`) | layout.01 to layout.05, widgets.03, widgets.04, screens.03 |
| MaterialDateTimePicker 1.5.1 `DatePickerDialog`, `MonthView`, `SimpleMonthView` (library) | `lib/screens/date_picker.dart` | widgets.06, text.05 |
| `Settings/SettingsActivity.java`, `SettingsFragment.java`, `xml/preferences_layout.xml` | `lib/screens/settings.dart` | widgets.07 |
| `About/AboutActivity.java`, `fragment_about.xml` | `lib/screens/about.dart` | text.01 |
| `Reminder/ReminderActivity.java`, `ReminderFragment.java`, `fragment_reminder.xml`, MaterialSpinner 1.1.0 | `lib/screens/reminder.dart` | widgets.08 |
| `Utility/StoreRetrieveData.java`, `ToDoItem.java`, the theme and Night mode preferences | `lib/store.dart`, `lib/platform.dart` | screens.01, screens.02 |
| TextDrawable `buildRound` | `LetterCircle` in `lib/widgets.dart` | text.05 |
| AppCompat 23.1 `Toolbar`, design 23.1 `FloatingActionButton` | `AppToolbar`, `Fab` in `lib/widgets.dart` | widgets.01 |
| every `TextView`, `EditText`, `Button` text | `lib/view_text.dart` (`ViewText`) and `MainActivity.layoutText` | text.01 to text.06 |
| `LinearLayout`, `layout_weight`, gravity | `lib/linear.dart` (`Linear`, `LP`, `FloorCenter`) | layout.01 to layout.04 |
| drawables (PNG, 9-patch, vector) | `lib/drawables.dart`, `assets/drawable/` | widgets.03 |
| several Activities with Intent extras | `lib/main.dart` (one Flutter app, `RwaRoute`), `MainActivity.kt` | screens.01 |

## Assets and their licences

- `assets/drawable/ic_*` and `ic_launcher.png`: the original's own drawables (MIT, `LICENSE-original`).
- `assets/drawable/abc_*`: AppCompat 23.1.0 resources (Android Open Source Project, Apache-2.0), drawable-xxhdpi, as the original's
  APK carries them.
- `assets/fonts/Roboto-Medium.ttf`: the font MaterialDateTimePicker 1.5.1 bundles (Roboto, Apache-2.0).
- The copy icon (`ic_content_copy_black_24dp.xml`, a Material icon, Apache-2.0) is drawn from its path data in `drawables.dart`.

## Run it

```sh
gh workflow run android-proof.yml -f config=examples/minimal-todo-flutter/rewrite-anything.config.json -f flutter=true \
  -f env_prefix=MINIMAL_TODO -f original_build='bash examples/minimal-todo-compose/original/build-original.sh' \
  -f source_repo=https://github.com/avjinder/Minimal-Todo -f source_sha=83bf4c6f56b808149481b0c4b5a88e8a2215e16b \
  -f emu_profile=pixel_2 -f appearance=light -f from_framework=android-views -f to_framework=flutter -f noise_floor=true \
  -f flows='examples/minimal-todo-compose/flows/add.yaml examples/minimal-todo-compose/flows/edit-date.yaml examples/minimal-todo-compose/flows/settings.yaml examples/minimal-todo-compose/flows/about.yaml'
```

Add `-f appearance=dark` for the dark run and `-f defects=true` for the planted defects ([defects.json](defects.json)). Widget tests
(every route builds, LinearLayout arithmetic): `flutter test test/screens_test.dart`.
