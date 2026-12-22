# Planted defects

## 22 Dec 2026: the patched port (React Native built from source, PREREG amendment 2)

Run: android-proof [51027577529](https://github.com/farisbasha/rewrite-anything/actions/runs/51027577529), branch
`rn-expo/rn063-text`, `defects=true`, light, hosted emulator, scored by `scripts/android-defects.mjs` (same rule as below). The
faithful column is the same port without a defect, light run
[51027535699](https://github.com/farisbasha/rewrite-anything/actions/runs/51027535699), where all 13 screens pass, so every defect
is judgeable under the stricter rule of `scripts/app-defects-md.mjs`.

| Id | Defect | Screen | Faithful port on that screen | Ink with the defect | Result | Evidence |
|---|---|---|---|---|---|---|
| d01-today-border | today's card border gray instead of primary | dashboard | PASS 99.69 | 93.92 | caught | diff cluster 6891 px² at 11,727 390x72 dp |
| d02-today-count | today's encounter count one higher | dashboard | PASS 99.69 | 99.41 | caught | diff cluster 85 px² at 378,765 5x6 dp; diff cluster 75 px² at 384,772 3x5 dp; diff cluster 60 px² at 377,773 5x4 dp |
| d03-time-24h | times in 24-hour format | day | PASS 100 | 98.48 | caught | ink match 98.48% < 98.5%, mostly in "9:30 AM - 10:30 AM" (52 %, the port has "09:30 - 10:30" there), "8:00 AM - 8:15 AM" (48 %, the port has "08:00 - 08:15" there); 2 RN element(s) missing in the native hierarchy: "8:00 AM - 8:15 AM", "9:30 AM - 10:30 AM"; the port has "today, tu, 22.dec, encounters, 2", "Corner bakery, 08:00 - 08:15", "08:00 - 08:15", "Mia Hoffmann, 09:30 - 10:30" and 2 more; ink colour differs in 2 element(s) by more than 64 levels: "9:30 AM - 10:30 AM" #000000 in the original, not found in the port (background there: moved, changed or gone); "8:00 AM - 8:15 AM" #000000 in the original, #C0C0C0 in the port |
| d04-no-check | no check icon before 'no encounters' | day-empty | PASS 100 | 50.38 | caught | diff cluster 94 px² at 123,572 12x8 dp; diff cluster 47 px² at 139,571 4x10 dp; diff cluster 38 px² at 147,571 5x9 dp |
| d05-outside-order | inside before outside | encounter | PASS 99.97 | 99.2 | caught | 2 element(s) more than 2 pt off: "outside" d=125.80000000000001, "inside" d=172.6; diff cluster 35 px² at 122,408 3x8 dp; diff cluster 35 px² at 294,408 3x8 dp |
| d06-save-enabled | save button at full opacity | encounter | PASS 99.97 | 60.33 | caught | diff cluster 142452 px² at 10,826 392x54 dp; diff cluster 39 px² at 198,856 3x2 dp; diff cluster 19 px² at 222,852 3x1 dp |
| d07-sort-name | people sorted by name only | directory | PASS 100 | 100 | missed | No-op on its screen (amendment 1, item 2): the Directory list is sorted by name. directory passed (ink 100%) |
| d08-total-persons | total persons one fewer | overview | PASS 100 | 99.88 | caught | diff cluster 35 px² at 386,168 2x4 dp; diff cluster 30 px² at 381,162 3x4 dp; diff cluster 22 px² at 380,168 3x3 dp |
| d09-tips-arrow | third tip without arrow | tips | PASS 100 | 99.69 | caught | diff cluster 402 px² at 371,467 17x16 dp |
| d10-menu-order | legal above settings | menu | PASS 100 | 97.65 | caught | ink match 97.65% < 98.5%, mostly in "settings" (50 %, the port has "legal" there), "legal" (50 %, the port has "settings" there); 2 element(s) more than 2 pt off: "settings" d=55.599999999999966, "legal" d=55.599999999999966; ink colour differs in 1 element(s) by more than 64 levels: "settings" #000000 in the original, not found in the port (background there: moved, changed or gone) |
| d11-switch-on | remind 6x a day switch on | settings | PASS 100 | 97.98 | caught | diff cluster 1329 px² at 350,302 37x22 dp; diff cluster 376 px² at 370,308 11x11 dp; diff cluster 375 px² at 356,308 11x11 dp |
| d12-legal-tab | imprint tab selected | legal | PASS 99.69 | 54.16 | other finding only | The screen fails (54.16 against 99.69 faithful: the imprint text replaces the privacy text), but no reason names the tab region. ink match 54.16% < 98.5%, mostly in "The user can create locations within the…" (40 %, the port has "As a service provider, we are responsibl…" there), "The user can create persons within the a…" (38 %, the port has "Kreativzirkel UG (haftungsbeschränkt) |
| d13-export-colour | export now in the text colour | export | PASS 100 | 99.41 | caught | ink colour differs in 1 element(s) by more than 64 levels: "export now" #17D9BD in the original, #7A7A7A in the port; diff cluster 113 px² at 221,776 8x13 dp; diff cluster 89 px² at 162,779 8x10 dp |
| d14-duration | 15 minutes selected by default | ventilation | PASS 100 | 95.05 | caught | diff cluster 2924 px² at 71,686 160x49 dp; diff cluster 2924 px² at 242,686 160x49 dp; diff cluster 47 px² at 104,705 6x11 dp |
| d15-circle-size | number circles 4 dp smaller | tip-not-feeling-well | PASS 100 | 84.14 | caught | diff cluster 3939 px² at 34,636 40x30 dp; diff cluster 2937 px² at 34,579 40x29 dp; diff cluster 2403 px² at 34,614 36x22 dp |
| d16-tab-case | tab labels not lowercased | directory | PASS 100 | 99.76 | caught | 5 RN element(s) missing in the native hierarchy: "directory", "diary", "add entry", "overview" and 1 more; the port has "more", "persons", "locations", "create new person" and 10 more; diff cluster 8 px² at 205,867 2x1 dp |

**14 of 16 caught**, on screens the faithful port passes. d07 is a no-op on its screen (registered as is, amendment 1); d12
fails its screen by 45 points of ink but outside the registered tab region, so the rule scores it *other finding only*.

## 18 Dec 2026: stock React Native 0.88.2

16 defects, fixed in [PREREG.md](PREREG.md) and [`examples/coronika-expo/defects.json`](../../../examples/coronika-expo/defects.json)
before the port (regions of d01 and d02 corrected in amendment 1, before any defect ran). Each is a build-time switch of the port
(`RWA_DEFECT=<id> ./build.sh` writes `src/rwaDefectId.js`), built alone and proved on the screen it touches, light, hosted emulator,
scored by `scripts/android-defects.mjs`: *caught* = the screen does not pass and a reason names the planted element or a diff cluster
overlaps the planted region; *other finding only* = it does not pass for other reasons; *missed* = it passes.

Run: android-proof 50333197996, port commit `b2d31e2` (18 December 2026). Two earlier defect runs are **void** and not counted:
50310693731 (every defect APK was built for arm64 and crashed on the x86_64 emulator; scored "caught" by the launcher screenshot)
and 50325659684 (the switch was a JSON file the bundle task ignores, so every defect build was the faithful port). See PORT-LOG
entries 20 and 21; the scorer now turns both cases into errors (#646, #649).

**Read this with the faithful column.** The faithful port passes only `export`, so on the other 12 screens a defect adds to an
existing failure (text width, mappings/text.md), and "caught" means the defect's region or element shows up in the findings on top of
that. Under the stricter rule of `scripts/app-defects-md.mjs` (judge a defect only where the clean port passes), only d13 is judgeable.

| Id | Defect | Screen | Faithful port on that screen | Ink with the defect | Result | Why missed (for a catch: the evidence) |
|---|---|---|---|---|---|---|
| d01-today-border | today's card border gray instead of primary | dashboard | FAIL 92.78 | 87.88 | caught | diff cluster 5610 px² at 11,727 390x72 dp; diff cluster 24 px² at 331,744 2x3 dp; diff cluster 14 px² at 361,744 1x3 dp |
| d02-today-count | today's encounter count one higher | dashboard | FAIL 92.78 | 92.51 | caught | diff cluster 80 px² at 384,772 3x6 dp; diff cluster 70 px² at 378,765 4x6 dp; diff cluster 58 px² at 378,772 5x5 dp |
| d03-time-24h | times in 24-hour format | day | CLOSE 97.31 | 96.5 | caught | ink match 96.5% < 98.5%, mostly in "9:30 AM - 10:30 AM" (23 %, the port has "09:30 - 10:30" there), "8:00 AM - 8:15 AM" (20 %, the port has "08:00 - 08:15" there), "daily overview" (17 %); 2 RN element(s) missing in t... |
| d04-no-check | no check icon before 'no encounters' | day-empty | FAIL 80.23 | 45.47 | caught | diff cluster 82 px² at 123,574 10x6 dp; diff cluster 42 px² at 139,571 3x10 dp; diff cluster 16 px² at 146,573 1x7 dp |
| d05-outside-order | inside before outside | encounter | CLOSE 98.64 | 97.92 | caught | ink match 97.92% < 98.5%, mostly in "add encounter" (22 %), "outside" (18 %, the port has "inside" there), "inside" (16 %, the port has "outside" there); 3 element(s) more than 2 pt off: "add encounter" d=2.3000000000... |
| d06-save-enabled | save button at full opacity | encounter | CLOSE 98.64 | 59.77 | caught | diff cluster 142314 px² at 10,826 392x54 dp; diff cluster 35 px² at 198,856 3x2 dp; diff cluster 20 px² at 222,852 3x1 dp |
| d07-sort-name | people sorted by name only | directory | FAIL 94.88 | 94.88 | missed | Scored *other finding only*. The Directory list is sorted by name, not by last use (amendment 1, item 2): the defect changes nothing there. Ink equals the faithful build (94.88). |
| d08-total-persons | total persons one fewer | overview | CLOSE 98.2 | 98.08 | caught | diff cluster 35 px² at 386,168 2x4 dp; diff cluster 30 px² at 381,162 3x4 dp; diff cluster 24 px² at 380,168 3x3 dp |
| d09-tips-arrow | third tip without arrow | tips | CLOSE 98.3 | 98 | caught | diff cluster 402 px² at 371,467 17x16 dp |
| d10-menu-order | legal above settings | menu | CLOSE 96.66 | 94.52 | caught | ink match 94.52% < 98.5%, mostly in "legal" (20 %, the port has "settings" there), "settings" (20 %, the port has "legal" there), "coronika version 2.1.1 made" (13 %); 2 element(s) more than 2 pt off: "settings" d=55.... |
| d11-switch-on | remind 6x a day switch on | settings | FAIL 93.51 | 91.66 | caught | diff cluster 1329 px² at 350,302 37x22 dp; diff cluster 376 px² at 370,308 11x11 dp; diff cluster 375 px² at 356,308 11x11 dp |
| d12-legal-tab | imprint tab selected | legal | FAIL 71.57 | 53.5 | missed | Scored *other finding only*. The screen fails much more (53.50 against 71.57 faithful: the imprint text replaces the privacy text), but the largest clusters lie in the text below the tabs, not in the registered tab region, and no reason names a tab. |
| d13-export-colour | export now in the text colour | export | PASS 99.28 | 98.8 | caught | ink colour differs in 1 element(s) by more than 64 levels: "export now" #17D9BD in the original, #838383 in the port; diff cluster 94 px² at 221,776 8x13 dp; diff cluster 52 px² at 210,779 1x10 dp |
| d14-duration | 15 minutes selected by default | ventilation | CLOSE 98.6 | 94.11 | caught | diff cluster 2924 px² at 71,686 160x49 dp; diff cluster 2924 px² at 242,686 160x49 dp; diff cluster 22 px² at 175,705 0x8 dp |
| d15-circle-size | number circles 4 dp smaller | tip-not-feeling-well | CLOSE 98.2 | 82.92 | caught | diff cluster 3939 px² at 34,636 40x30 dp; diff cluster 2937 px² at 34,579 40x29 dp; diff cluster 2403 px² at 34,614 36x22 dp |
| d16-tab-case | tab labels not lowercased | directory | FAIL 94.88 | 94.7 | caught | ink match 94.7% < 98.5%, mostly in "manage directory" (34 %), "search" (18 %); 5 RN element(s) missing in the native hierarchy: "directory", "diary", "add entry", "overview" and 1 more; the port has "more", "persons",... |

**14 of 16 caught** by the pre-registered rule (`android-defects.mjs`); 2 missed (scored *other finding only*: d07 is a no-op on
its screen; d12 fails the screen by ink, not in its region). On the only screen the faithful port passes, **1 of 1** (d13, export) caught.

How it ran: hosted workflow "Android proof (hosted emulator)", `defects=true`, light, run 50333197996.
