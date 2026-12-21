# Pre-registration: android-views-to-flutter

This file gives the checker its sections and points to the full pre-registration,
[examples/minimal-todo-flutter/PREREG.md](../../../examples/minimal-todo-flutter/PREREG.md), committed with it before any port file.
Where the two differ, the full one holds.

## Application

- URL: https://github.com/avjinder/Minimal-Todo
- Commit: 83bf4c6f56b808149481b0c4b5a88e8a2215e16b (13 Nov 2018)
- Licence: MIT (licence file read, copyright 2015 Avjinder; copy in examples/minimal-todo-flutter/LICENSE-original)
- What it is: a to-do list for Android with reminders, written with Android Views and XML layouts, Java, AppCompat and Design Support
  Library 23.1, targetSdk 23. About 3,700 lines, 6 activities.
- Size: 8 screens, each light and dark (16 states), and 4 behaviour flows with 13 checkpoints.
- Candidates: the same original as `android-views-to-compose` (see its pre-registration for the search and the applications passed
  over). Reusing it puts the Compose and the Flutter port against one reference.

## Proof kind and setup

App mode, Android. Hosted emulator: API 34 `google_apis` x86_64, `pixel_2` profile, light and dark (`.github/workflows/android-proof.yml`).
The original is built in the job from its pinned source by `bash examples/minimal-todo-compose/original/build-original.sh`; the data
is the Compose proof's seed (six to-dos, three with a reminder). Port: Flutter 3.50.3.

## What will be compared

Eight screens (first viewport), each in light and dark: 16 results. Four Maestro flows (13 checkpoints per appearance).

| Screen | Route | What is on it |
|---|---|---|
| list | `/` | toolbar, list of 6 to-dos (letter circle, title, reminder time on 3), FAB |
| menu | `/menu` | the list with the overflow menu open (Settings, About) |
| add | `/add` | empty new to-do form, Remind me switch off, send FAB |
| edit | `/edit?id=…01` | the form of a to-do with a reminder: date and time fields and the reminder line |
| date | `/date?id=…01` | the date picker dialog over the edit form |
| settings | `/settings` | the Night mode preference |
| about | `/about` | icon, name, version, author, contact link |
| reminder | `/reminder?id=…03` | reminder screen: text, Snooze spinner, Remove button |

## Pass criteria

The default Android thresholds of `rwa prove`: ink match, solid diff clusters and element frames. No waiver, mask, flat colour or
threshold change. The application passes with 16 of 16 screens and 24 of 24 judgeable flow checkpoints (edit-date 04 excluded because
the original varies, the Compose proof's A/A data and the general rule of `docs/flows.md`), with no failed step, in two runs. Fourteen
planted defects are fixed in advance, each scored caught or not by `scripts/android-defects.mjs`; predicted 13 of 14.

## Not compared

- scrolling below the first viewport, swipe to delete, drag to reorder, the snackbar
- the time picker, the snooze spinner's open list
- reminders as alarms and notifications (`AlarmManager`, the notification)
- rotation, font scale, the application's 11 translations
- an AlertDialog (the application has none), a physical phone, iOS

## Amendments

None yet.
