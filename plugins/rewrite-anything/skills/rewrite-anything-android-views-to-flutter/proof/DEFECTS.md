# Planted defects

Fourteen defects, pre-registered with their prediction (13 of 14 caught, d14 missed) in
[PREREG.md](../../../examples/minimal-todo-flutter/PREREG.md#planted-defects-fixed-now) and
[defects.json](../../../examples/minimal-todo-flutter/defects.json) before the port. d1 to d10 are the Compose proof's ten on the same
screens; d11 to d14 are mistakes a Flutter port makes. Each is a build-time switch (`RWA_DEFECT=<id>`, a Dart define), built and
proved alone on its screen. Caught = the screen does not pass and a reason names the element (regex) or a solid diff cluster
overlaps the region in `defects.json`.

| Id | Defect | Where | Expected finding | Result | Why missed |
|---|---|---|---|---|---|
| d1-circle-colour | the first to-do's letter circle in another Material colour | list | diff cluster on the circle | caught | |
| d2-no-time | the first to-do's reminder time not shown | list | "Mar 14, 2030  6:30 PM" missing | caught | |
| d3-row-height | rows 56 dp instead of 64 dp | list | clusters down the list | caught | |
| d4-fab-margin | the FAB 24 dp from the edges instead of 16 dp | list | cluster at the FAB | caught | |
| d5-menu-order | About above Settings | menu | both items off by 48 dp | caught | |
| d6-hint | the title hint "Name" instead of "Title" | add | "Title" missing | caught | |
| d7-switch-off | the Remind me switch off on a to-do with a reminder | edit | "ON" missing, cluster at the switch | caught | |
| d8-wrong-day | the picker selects the 15th instead of the 14th | date | "14" and the selected day differ | caught | |
| d9-summary | the Night mode summary of the other state | settings | "Night mode is off" missing | caught | |
| d10-remove-colour | the Remove button in the accent colour | reminder | cluster over the button | caught | |
| d11-fractional-text | text sizes as fractional pixels (`sp * density`) | about | clusters in the text | caught | |
| d12-date-format | the date field `MMM d, yyyy` instead of `d MMM, yyyy` | edit | "14 Mar, 2030" missing | caught | |
| d13-row-gap | list rows without their 1 dp bottom margin | list | clusters down the list | caught | |
| d14-barrier-default | the picker's barrier `Colors.black54` instead of the window's 0.6 dim | date | predicted: none (missed) | caught | |

**14 of 14 caught** (prediction: 13 of 14).

How it ran: hosted run 50701560135 (`android-proof.yml`, light, `defects=true`, emulator API 34 `pixel_2`, commit 9a7de3b7, the
commit of both counted runs), 21 December 2026, scored by `node scripts/android-defects.mjs score` with the rule above, fixed
before the run. Ink match and evidence per defect, as the script wrote them:

- d1-circle-colour: ink 97.2 %; diff cluster 8931 px² at 17,90 43x43 dp
- d2-no-time: ink 98.17 %; 1 element missing in the port: "Mar 14, 2030  6:30 PM"
- d3-row-height: ink 73.53 %; diff cluster 8936 px² at 17,416 43x43 dp; 5921 px² at 16,262 44x30 dp
- d4-fab-margin: ink 97.25 %; diff cluster 3862 px² at 346,643 49x53 dp
- d5-menu-order: ink 99.02 %; 2 elements more than 2 pt off: "Settings" d=48.3, "About" d=47.7
- d6-hint: ink 99.44 %; 1 element missing in the port: "Title"; the port has "Name"
- d7-switch-off: ink 97.4 %; largest diff cluster 1469 px² at the switch, "ON" missing (the port has "OFF")
- d8-wrong-day: ink 87.04 %; largest diff cluster 4541 px² on "14 March 2030 selected" (the port has "14 March 2030")
- d9-summary: ink 99.91 %; 1 element missing in the port: "Night mode is off"; the port has "Night mode is on"
- d10-remove-colour: ink 39.23 %; diff cluster 130050 px² at 0,660 411x47 dp
- d11-fractional-text: ink 97.89 %; ink below 98.5 %; diff clusters of 34 to 36 px² in the text
- d12-date-format: ink 98.58 %; 1 element missing in the port: "14 Mar, 2030"; the port has "Mar 14, 2030"
- d13-row-gap: ink 91.65 %; diff clusters of 1142 and 1134 px² at 17,410 and 17,441 dp
- d14-barrier-default: ink 99.17 %; flat surface in the wrong colour: 299940 px²; solid clusters of 1 to 4 px²

d14 was predicted missed and is scored caught. Its screen fails on the flat-surface check (299940 px² of the dimmed screen in the
wrong colour), which names no element; the catch comes from the region rule, and its pre-registered region is the whole screen, so
any solid cluster overlaps it (the largest is 4 px²). The prediction was wrong, not the scoring: the rule and the region were fixed
before the run.
