# Minimal-Todo, Android Views to Flutter: pre-registration

Written 20 December 2026, before any port file exists. Nothing of the Flutter port has been written, built or captured. The original
was built and captured by the `android-views-to-compose` proof; this proof uses the same original, the same device, the same data and
the same flows, so the two ports are measured against one reference.

Why: the first proof of the `android-views-to-flutter` pack. A classic Android application (XML layouts, Activities and Fragments,
Java, the Support Library) rewritten in Flutter: Flutter draws every pixel itself, so nothing of Android's view system or text
rendering is reused, as it was in the Compose port.

## Application

[avjinder/Minimal-Todo](https://github.com/avjinder/Minimal-Todo), pinned at `83bf4c6f56b808149481b0c4b5a88e8a2215e16b` (13 Nov 2018),
MIT (licence file read, copy in `LICENSE-original`). Java, XML layouts, AppCompat and Design Support Library 23.1, targetSdk 23,
6 activities. Chosen because its original is already pre-registered, built and measured
([`examples/minimal-todo-compose/PREREG.md`](../minimal-todo-compose/PREREG.md)): the facts of the original listed there (the dark form
in light mode, the forced keyboard, the library date picker drawn on a canvas, no AlertDialog) hold here unchanged.

## Reused by path, unchanged

These files describe the original and the experiment, not a port. This proof uses them where they are, unedited:

| What | File |
|---|---|
| Original build (pinned clone, route hook patch, debuggable Release, TextDrawable from source, JDK 8) | `examples/minimal-todo-compose/original/build-original.sh`, `original/original.patch` |
| Data (six to-dos, three with a reminder in 2030; theme and Night mode preferences) | `examples/minimal-todo-compose/seed/seed.mjs` |
| Flows | `examples/minimal-todo-compose/flows/add.yaml`, `edit-date.yaml`, `settings.yaml`, `about.yaml` |
| A/A data of the original (edit-date 04) | `examples/minimal-todo-compose/aa/edit-date-04.json` |

The ledger records a run only when the original is built by exactly
`bash examples/minimal-todo-compose/original/build-original.sh` (the committed script, never a free-form command).

## Device

Hosted `ubuntu-latest`, Android emulator API 34 `google_apis` x86_64, profile **pixel_2** (1080 x 1920, 420 dpi),
`android-proof.yml` with `emu_profile=pixel_2`, Flutter 3.50.3 (the workflow's pin). Light and dark: the application has its own Night
mode setting; the seed turns it on when the device is dark. Emulator captures only, never mixed with phone captures.

## Screens (first viewport), light and dark: 16 results

The same eight screens and routes as the Compose proof (config: [rewrite-anything.config.json](rewrite-anything.config.json)):

| Screen | Route | What is on it |
|---|---|---|
| list | `/` | toolbar, list of 6 to-dos: letter circle, title, reminder time on 3 of them; FAB |
| menu | `/menu` | the list with its overflow menu open (Settings, About) |
| add | `/add` | empty new to-do form: title and description fields, Remind me switch off, send FAB |
| edit | `/edit?id=…01` | the form of a to-do with a reminder: date and time fields and the reminder line |
| date | `/date?id=…01` | the date picker dialog (wdullaer MaterialDateTimePicker 1.5.1 in the original) over the edit form |
| settings | `/settings` | the Night mode preference |
| about | `/about` | icon, name, version, author, contact link |
| reminder | `/reminder?id=…03` | reminder screen: to-do text, Snooze spinner, Remove button |

The port opens a screen from `am start --es RwaRoute <route>` (`routeMode: launch-arg`), with the same state the original's route hook
gives it: `menu` opens the overflow menu after the list is shown, `date` opens the picker after the form has taken focus.

## Behaviour: flows

The four Maestro flows of the Compose proof, judged by `rwa flows run` in the same hosted runs (`android-proof.yml`, input `flows`):

| Flow | Checkpoints | Also required |
|---|---|---|
| add | 01-list, 02-add-empty, 03-title-typed | the new to-do is on the list after send (assert) |
| edit-date | 01-edit, 02-picker, 03-edit-new-date, 04-list-updated | every step runs on the port |
| settings | 01-menu, 02-settings, 03-settings-switched, 04-list-switched | |
| about | 01-about, 02-list | |

**edit-date 04-list-updated is not judgeable: the original varies.** This is the Compose proof's amendment 4, measured on the original
alone with the same flow file, settle conditions (`waitForAnimationToEnd`, `rwa-settle-insets`) and device: light 2 of 4 runs without
the system-bar inset, dark 2 of 5 ([data](../minimal-todo-compose/aa/edit-date-04.json)). The rule is the general one in
[`docs/flows.md`](../../docs/flows.md#when-the-original-varies-aa): the exclusion depends on the original only, so it carries over to
any port of it under the same flow and device. The checkpoint stays in the flow, is captured and reported, and is judged again if later
A/A runs of the original agree. Results read "N of 12 judgeable checkpoints, 1 excluded because the original varies" per appearance:
**24 judgeable flow results** next to the 16 screen results.

## What counts

A screen or checkpoint passes only with the default Android thresholds of `rwa prove` (ink match against the original, solid diff
clusters, element frames), no waiver, no mask, no flat colour and no threshold change. The noise floor of the original is measured in
the same run.

**The application passes with 16 of 16 screens and 24 of 24 judgeable checkpoints, with no failed step, in two runs** (each run =
light and dark on the same commit). Otherwise it fails and is reported with its numbers as they are. The **first complete run** of the
port is kept and published before any fix. A ledger run (light, all screens and flows, from `main`, original built by the committed
script) is made only after the bar is met.

No comparator, driver, threshold, screen list, route, flow or seed change after the port starts; a necessary one is reported as a
dated amendment here, before the run it affects.

## What the port may and may not do

Written now so that no result can move the line.

- **Flutter draws everything.** Flutter framework and Material library widgets (`MaterialApp`, `Scaffold`, `ListView.builder`,
  `InkWell`, `EditableText`, `Navigator`, dialogs and popup routes), with sizes and colours from the original's XML, its resources and
  the Support Library 23.1 / platform resources it uses, plus the general platform rules written in the pack with evidence.
- **Allowed through a platform channel: facts, never pixels.** The app's files directory, the original's own preference files
  (`SharedPreferences` names the original uses), showing and hiding the soft keyboard, and **text measurements** from Android's text
  layout (line boxes, baselines, glyph advances, line breaks) for the original's fonts and sizes. These are numbers the port then draws
  with Flutter.
- **Not allowed:** bitmaps drawn by Android (no rendering of text or views to an image), platform views, Android `View`s or
  `Drawable`s drawn by Android, and any coordinate, size, colour or text read from a capture of the original or from the judge's
  output for a screen. Captures may be looked at as a visual reference.
- **Images:** the original's and the Support Library's drawables (PNG, 9-patch, vector path data) are copied into the Flutter app as
  assets and drawn by Flutter, as the Compose port copied them into `res/`.
- **Behaviour is part of the port:** navigation, add, edit and save, the date picker, the overflow menu, Settings, About, the reminder
  screen, storage in the original's format (`files/todoitems.json` and the original's preference names, so the same seed serves both
  apps).

## Planted defects (fixed now)

Each is a build-time switch of the port (`RWA_DEFECT=<id> ./build.sh`, a Dart define), built and proved alone on the screen it
touches, light, by `android-proof.yml` with `defects=true` and scored by `scripts/android-defects.mjs`. Caught = that screen does not
pass AND the failure points at the defect: a reason names the element (regex), or a solid diff cluster overlaps the region in
[defects.json](defects.json). A defect whose run is missing is an error. d1 to d10 are the Compose proof's ten, on the same screens;
d11 to d14 are mistakes a Flutter port makes. Prediction written now: **13 of 14 caught; d14 missed** (a 0.54 against 0.6 dim of
the whole screen is a small colour change everywhere and no solid cluster).

| Id | Screen | Defect | Predicted |
|---|---|---|---|
| d1-circle-colour | list | the first to-do's letter circle in another Material colour | caught |
| d2-no-time | list | the reminder time line of the first to-do not shown | caught |
| d3-row-height | list | rows 56 dp instead of `?android:listPreferredItemHeight` (64 dp on this device) | caught |
| d4-fab-margin | list | the FAB 24 dp from the edges instead of 16 dp | caught |
| d5-menu-order | menu | About above Settings | caught |
| d6-hint | add | the title hint "Name" instead of "Title" | caught |
| d7-switch-off | edit | the Remind me switch off although the to-do has a reminder | caught |
| d8-wrong-day | date | the picker selects the 15th instead of the 14th | caught |
| d9-summary | settings | the Night mode summary text of the other state | caught |
| d10-remove-colour | reminder | the Remove button in the accent colour instead of the primary one | caught |
| d11-fractional-text | about | text sizes kept as fractional pixels (Flutter's `sp * density`) instead of the whole pixels `TextView` uses | caught |
| d12-date-format | edit | the date field formatted `MMM d, yyyy` instead of the original's `d MMM, yyyy` | caught |
| d13-row-gap | list | `ListView.builder` rows without the 1 dp bottom margin of the original's row layout | caught |
| d14-barrier-default | date | the dialog's barrier left at Flutter's default (`Colors.black54`) instead of the window's 0.6 dim | missed |

## Not covered

- scrolling below the first viewport, swipe to delete, drag to reorder, the snackbar after a delete
- the time picker, the snooze spinner's open list
- **reminders as alarms and notifications** (the original schedules them with `AlarmManager` and posts a notification): whatever the
  port does there is not proved by this proof
- rotation, font scale, the application's 11 string translations
- an `AlertDialog` (the application has none)
- the list after an edit is saved (edit-date 04): not judged, because the original itself lands in two states there
- a physical phone, any other emulator profile, iOS

## Amendments

None yet. Each change after the port starts: date, what changed, why, merged before the run it affects.
