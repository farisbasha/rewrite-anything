# Proof

**Experimental. No ledger run.** Reports: [proof-report.v0.json](proof-report.v0.json) (light), [proof-report.dark.v0.json](proof-report.dark.v0.json)
(counted run 2); notes: [PREREG.md](PREREG.md), [PORT-LOG.md](PORT-LOG.md), [DEFECTS.md](DEFECTS.md).

The proven Minimal-Todo original (avjinder/Minimal-Todo at `83bf4c6f`, Java and XML Views, Support Library 23.1) ported to Flutter
(`examples/minimal-todo-flutter`): Flutter draws every pixel; through a platform channel the port asks Android only for facts (text
measurements, density, the original's preference files, the keyboard). The original, its build script, seed, flows and A/A data
are the Compose proof's (`examples/minimal-todo-compose`), reused by path.

## Results

Hosted Android emulator (`android-proof.yml`: API 34 `google_apis` x86_64, `pixel_2`, Flutter 3.50.3), the original built from its
pinned source by `examples/minimal-todo-compose/original/build-original.sh`, light and dark. The bar (PREREG.md): every screen and
every judgeable flow checkpoint passes, no failed step, in two runs on one commit.

| Run | Screens | Judgeable flow checkpoints | Excluded |
|---|---|---|---|
| first complete run (50664556979 / 50664567956) | 8 of 16 | 13 of 24 | edit-date 04 |
| 1 (50694769135 light / 50694786441 dark) | **16 of 16** | **24 of 24** | edit-date 04, the original varies |
| 2 (50697664937 light / 50701837583 dark) | **16 of 16** | **24 of 24** | edit-date 04, the original varies |

Both counted runs are on commit 9a7de3b7 (the port's files have not changed since). The noise floor of the original was 100 %,
0 px², 0 dp on every screen in all four runs. Every flow step ran on both apps.

**Screens** (status, ink %, largest diff cluster px², element frames within 2 dp), run 2; run 1 has the same numbers:

| Screen | Light | Dark |
|---|---|---|
| list | pass 99.94, 0, 11/11 | pass 99.88, 0, 11/11 |
| menu | pass 99.66, 0, 2/2 | pass 99.87, 0, 2/2 |
| add | pass 99.84, 0, 5/5 | pass 99.82, 0, 5/5 |
| edit | pass 99.20, 22, 11/11 | pass 99.18, 22, 11/11 |
| date | pass 99.39, 3, 39/39 | pass 99.50, 3, 39/39 |
| settings | pass 99.98, 0, 4/4 | pass 99.97, 0, 4/4 |
| about | pass 99.65, 0, 7/7 | pass 99.63, 5, 7/7 |
| reminder | pass 99.97, 0, 5/5 | pass 99.93, 0, 5/5 |

The worst element frame is 0 dp on every screen.

**Flow checkpoints** (ink %), run 2, light / dark: about 01 99.65 / 99.63, 02 99.94 / 99.88; add 01 99.94 / 99.88, 02 99.84 / 99.82,
03 99.83 / 99.81; edit-date 01 99.12 / 99.11, 02 99.44 / 99.54, 03 98.89 / 98.88; settings 01 99.66 / 99.70, 02 99.98 / 99.97,
03 99.97 / 99.98, 04 99.88 / 99.94. Run 1 is the same except settings 01 dark (99.87). The closest is edit-date 03 (98.88 against
the 98.5 limit).

**Excluded: edit-date 04-list-updated, the original varies.** Run alone, the original lands at this checkpoint either with its list
window under the status bar or settled (A/A: light 2 of 4, dark 2 of 5 without the inset,
[data](../../../examples/minimal-todo-compose/aa/edit-date-04.json), the Compose proof's amendment 4, rule in `docs/flows.md`). The
exclusion was pre-registered for this port with the same rule. It is still captured: in run 1 it failed in light and passed in dark
(99.87); in run 2 it failed in both. Every time it failed, the original's first row sat at y 69 dp, the state without the inset; the
port's at 93 dp.

## Planted defects

14 of 14 caught (prediction 13 of 14: d14 was expected to be missed), run 50701560135 on the counted commit. Table and evidence:
[DEFECTS.md](DEFECTS.md).

## How the port got there

Seven iterations after the first complete run, each in the [port log](PORT-LOG.md) with its runs, the cause read from the captures,
frames and sources, and the rule it became. Three diagnostic builds (on a separate branch, not proof runs) found the last cause: a
release build prints a `Rect` as `Instance of 'Rect'`, so a shadow cache keyed on that string gave every FAB the first FAB's shadow.

## Not covered

- scrolling below the first viewport, swipe to delete, drag to reorder, the snackbar after a delete
- the time picker, the snooze spinner's open list
- reminders as alarms and notifications (`AlarmManager` and the notification the original posts): not proved
- rotation, font scale, the application's 11 string translations
- an `AlertDialog` (the application has none)
- the list after an edit is saved (edit-date 04): captured, not judged, because the original itself lands in two states there
- a physical phone, any other emulator profile, iOS
- the elevation shadow is an approximation of Android's (`mappings/widgets.md`, widgets.12); it passes here, at 6 dp and 16 dp
