# Planted defects

A proof that cannot fail proves nothing. The 18 planted defects of the ionic-conference-app proof were fixed in
[PREREG.md](PREREG.md) and [`examples/ionic-conference-expo/defects.json`](../../../examples/ionic-conference-expo/defects.json)
before the port existed. Each is a build-time switch of the port (`RWA_DEFECT=<id> ./build.sh`), built alone and proved on the
screen it touches, light, hosted emulator API 34, scored by `scripts/android-defects.mjs`: *caught* = the screen does not pass and
a reason names the planted element or a diff cluster overlaps the planted region; *other finding only* = it does not pass for
other reasons; *missed* = it passes. PREREG adds the rule that decides what counts: a defect is **judged only where the faithful
port passes its screen** in the same run (a failing baseline cannot show a planted defect).

Run: android-proof [50710696272](https://github.com/farisbasha/rewrite-anything/actions/runs/50710696272) (`defects=true`, light),
branch `ionic-expo/port` at `ac1caa42` (before the rebase onto `main`; the port's source there is the one of iteration 5, `2ed3c9cd`,
only documents changed in between). The faithful port of the same run gives the same verdicts as iteration 5 light
(run 50702720416): it passes login, signup, support and account, nothing else. An earlier defects run, 50709584713, is **void**
and not counted: the emulator image download failed and no defect ran.

## Result

**By the pre-registered rule: 3 of 4 judged defects caught** (d14, d15, d18); **1 missed** (d16, the user name in bold on the
account screen). The other 14 defects sit on screens the faithful port already fails, so they are **not judged**.

For those 14, read as extra information and not as the result: in 10 the findings point at the defect on top of the baseline
failure (d01-d04, d06-d09, d11, d13); d17 is *other finding only*; and d05, d10 and d12 are **not evidence (caught on the
faithful build too)**: the same scorer, run on the faithful port's record of the same screen in the same run, already scores them
caught with nothing planted (issue #841). They are not counted as caught.

Across all 18: 13 point at the defect (3 of them judged), 2 missed (d16, d17), 3 not evidence. The summary line of the run log
("16 of 18 caught") is the scorer's raw count: it includes the three not-evidence rows and the 14 rows this proof does not judge.
No threshold, region or element pattern was changed after the result.

| Id | Defect | Screen | Faithful port (same run, ink %) | Ink with the defect | Scorer | Registered rule | Counted as | Evidence, or why missed |
|---|---|---|---|---|---|---|---|---|
| d01-track-bar | Ionic Tooling's track bar in the Ionic colour instead of the Tooling colour | schedule | FAIL 91.09 | 90.87 | caught | not judged | caught | diff cluster 220 px² at 16,449 1x42 dp |
| d02-time-dash | session times joined by a hyphen instead of an em dash | schedule | FAIL 91.09 | 86.59 | caught | not judged | caught | 19 RN element(s) missing in the native hierarchy: "Breakfast 8:00 am — 9:00 am: Dining Hall", "8:00 am — 9:00 am: Dining Hall", "University of Ionic 9:15 am — 9:30 am: H…", "9:15 am — 9:30 am: Hall 3" and 15 more; the port has "Favorites", "Tracks", "Breakfast 8:00 am - 9:00 am: Dining Hall", "8:00 am - 9:00 am: Dining Hall" and 19 more; diff cluster 25 px² at 215,244 0x10 dp; diff cluster 25 px² at 219,244 0x10 dp |
| d03-favorites-chip | the Favorites chip drawn selected | schedule | FAIL 91.09 | 86.09 | caught | not judged | caught | diff cluster 2064 px² at 88,121 21x31 dp; diff cluster 19 px² at 86,132 0x7 dp; diff cluster 18 px² at 30,132 0x7 dp |
| d04-food-unchecked | the Food track unchecked | schedule-filter | FAIL 93.16 | 93.08 | caught | not judged | caught | diff cluster 62 px² at 381,438 12x9 dp |
| d05-favorites-toggle | the Favorites only toggle on | schedule-filter | FAIL 93.16 | 90.33 | caught | not judged | not evidence | Not evidence: on the faithful port the same rule already scores it caught (an 11 px² text cluster at 380,135 inside the registered region). The defect build adds much larger clusters (below), but the rule cannot tell them from the baseline. Defect build: diff cluster 1198 px² at 381,128 14x18 dp; diff cluster 780 px² at 361,130 11x13 dp; diff cluster 184 px² at 376,131 3x11 dp |
| d06-menu-selected | Speakers highlighted instead of Schedule | menu | FAIL 94.71 | 41.91 | caught | not judged | caught | diff cluster 176230 px² at 0,134 293x95 dp; diff cluster 108 px² at 29,210 10x2 dp; diff cluster 84 px² at 22,151 16x1 dp |
| d07-menu-order | Support above Account | menu | FAIL 94.71 | 93.29 | caught | not judged | caught | ink match 93.29% < 98.5%, mostly in "menu" (30 %), "Account" (14 %, the port has "Support" there), "Support" (13 %, the port has "Account" there); largest diff cluster 653 px² > 150 px² at [54,1149 49x21] px, mostly in "Account" (100 %, the port has "Support" there); flat surface in the wrong colour: 171 px² of background or card fill differ from the original by more than the flat-colour tolerance, mostly in "Account" (100 %, the port has "Support" there) |
| d08-session-location | the location line not shown | session | FAIL 89.92 | 76.05 | caught | not judged | caught | 1 RN element(s) missing in the native hierarchy: "Hall 1"; the port has "Watch", "Add to Calendar", "Mark as Unwatched", "Download Video" and 5 more; diff cluster 74 px² at 18,430 8x11 dp |
| d09-session-track-colour | the track name in the medium grey instead of the track colour | session | FAIL 89.92 | 89.74 | caught | not judged | caught | diff cluster 20 px² at 40,158 0x8 dp |
| d10-speaker-title | the first speaker's title not shown | speakers | FAIL 86.6 | 84.96 | caught | not judged | not evidence | Not evidence: on the faithful port the ink reason already names "Software Engineer" (the registered element pattern), so the rule scores it caught with nothing planted. Defect build: ink match 84.96% < 98.5%, mostly in "Software Engineer" (14 %), "Charlie Cheetah profile picture" (11 %); largest diff cluster 179 px² > 150 px² at [246,426 22x27] px, mostly in "Burt Bear" (57 %), "Software Engineer" (38 %); 5 RN element(s) missing in the native hierarchy: "Burt Bear profile picture Burt Bear Soft…", "Software Engineer", "Eva Eagle", "Eva Eagle profile picture" and 1 more; the port has "Burt Bear profile picture Burt Bear", "Schedule", "Speakers", "Map" and 1 more |
| d11-speaker-avatar | the speaker photo 60 dp instead of 70 dp | speaker | CLOSE 97.56 | 96.08 | caught | not judged | caught | diff cluster 8035 px² at 171,139 69x69 dp; diff cluster 570 px² at 196,162 22x24 dp; diff cluster 453 px² at 190,153 15x14 dp |
| d12-about-date | the conference date one day later | about | FAIL 90.34 | 90.31 | caught | not judged | not evidence | Not evidence: the defect build's reasons do name the planted element ("Date May 17, 2047" missing), but on the faithful port text clusters inside the registered region (313,675 and nearby) already score it caught. Defect build: 2 RN element(s) missing in the native hierarchy: "The Ionic Conference is a one-day event …", "Date May 17, 2047"; the port has "The Ionic Conference is a one-day event …", "Madison, WI", "Date May 18, 2047", "May 18, 2047" and 5 more; diff cluster 28 px² at 313,675 0x11 dp; diff cluster 27 px² at 301,676 0x10 dp |
| d13-about-location | the location select on Austin, TX instead of Madison, WI | about | FAIL 90.34 | 24.48 | caught | not judged | caught | 1 RN element(s) missing in the native hierarchy: "Location, Madison, WI"; the port has "Location, Austin, TX", "Austin, TX", "May 17, 2047", "Date" and 4 more |
| d14-signup-colour | the Signup button in the primary colour instead of light | login | PASS 99 | 77.47 | caught | judged | caught | diff cluster 39510 px² at 213,472 175x35 dp; diff cluster 36 px² at 322,486 3x2 dp; diff cluster 17 px² at 310,485 0x6 dp |
| d15-support-rows | the message field 5 rows high instead of 6 | support | PASS 99.26 | 59.76 | caught | judged | caught | diff cluster 37201 px² at 23,462 365x18 dp; diff cluster 1212 px² at 230,478 155x1 dp; diff cluster 1194 px² at 27,478 153x1 dp |
| d16-account-bold | the user name in bold | account | PASS 99.54 | 99.52 | missed | judged | missed | Missed. Account passes with the defect (ink 99.52 against 99.54 faithful, largest cluster 0 px², the "Jordan Lee" frame unchanged). Bold adds about 770 dark pixels (16 %) to the name, but only as one- or two-pixel stroke edges: no solid cluster forms and the whole-screen ink barely moves. |
| d17-tutorial-skip | Skip in the medium grey instead of the primary colour | tutorial | FAIL 82.45 | 82.24 | other finding only | not judged | missed | Other finding only. The ink-colour reason does name the button ("SKIP" #0054E9 in the original, #636469 in the port), but the defect was registered with a region only, no element pattern, and no solid cluster lies in the region; the rule is not changed after the result. Tutorial also fails on the faithful port. |
| d18-signup-button | the Create button not full width | signup | PASS 99.42 | 62.85 | caught | judged | caught | diff cluster 64453 px² at 110,472 278x35 dp; diff cluster 1881 px² at 109,476 278x34 dp; diff cluster 86 px² at 87,485 6x9 dp |

How the not-evidence rows were found: `judgeDefect` of `scripts/android-defects.mjs` run locally on the run's artifact gives the
same 18 results as the run; run on the faithful records (`runs/<screen>/0001/result.json` of the same artifact) it scores d05, d10
and d12 caught and every other defect *other finding only* or *missed*.
