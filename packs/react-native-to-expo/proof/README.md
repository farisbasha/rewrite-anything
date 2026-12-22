# Proof

coronika (bare React Native 0.63.4, MIT, pinned in [PREREG.md](PREREG.md)) against its Expo SDK 58 port
([`examples/coronika-expo`](../../../examples/coronika-expo)) on the hosted Android emulator (API 34 `google_apis` x86_64,
pixel_6), the original built in the job.

**Ledger run from `main`** (22 December 2026, the port as merged in #905, judge `a56b138`):
[android-proof run 51048193461](https://github.com/farisbasha/rewrite-anything/actions/runs/51048193461), light, all 13 screens and
the 3 flows, noise floor on: **pass, 13 of 13 screens, 13 of 13 checkpoints**, no waiver, no mask beyond the registered system
bars, recorded by the Proof ledger (publish) run 51060033298. Report:
[results/ledger-51048193461.proof-report.v0.json](results/ledger-51048193461.proof-report.v0.json). Dark from `main` at `faa36a0`
(the same port tree; the judge includes #895 like the light run):
[run 51066759279](https://github.com/farisbasha/rewrite-anything/actions/runs/51066759279), 13 of 13 screens, 13 of 13 checkpoints,
noise floor 100 % (not a ledger entry: the ledger records light runs). Together the pre-registered 26 of 26 screens and 26 of 26
checkpoints. An earlier dark run from `main` at `b6ddc12` (#905, before #895), [51045546912](https://github.com/farisbasha/rewrite-anything/actions/runs/51045546912),
had the same result.

**Read with the caveat:** the port builds React Native 0.88.2 from source with a patch restoring React Native 0.63's Android
text and keyboard rules (PORT-LOG 27, PREREG amendment 2). Stock React Native 0.88.2 with the same app code scores 4 of 13
screens and 0 of 13 checkpoints (light, run 51013981440), all of it text width and the keyboard inset.

The earlier result ([proof-report.v0.json](proof-report.v0.json), run 50310693731) and the 18 Dec ledger run
([50351291496](https://github.com/farisbasha/rewrite-anything/actions/runs/50351291496), 1 of 13, 0 of 13) stay on record below.

## Result (run 4: port commit `410e35b`, runs 50310693731 light and 50310708345 dark)

History: the stock port of 18 Dec. The 22 Dec sections below supersede it.

Noise floor of the original, 3 captures per screen: 100 % ink, 0 px, 0 dp on all 13 screens, light and dark.

| Screen | Light | Dark |
|---|---|---|
| export | **PASS** 99.28 % | **PASS** 99.14 % |
| encounter | CLOSE 98.64 % | CLOSE 98.36 % |
| ventilation | CLOSE 98.60 % | CLOSE 98.18 % |
| tips | CLOSE 98.30 % | CLOSE 97.61 % |
| overview | CLOSE 98.20 % | CLOSE 97.67 % |
| tip-not-feeling-well | CLOSE 98.20 % | CLOSE 96.79 % |
| day | CLOSE 97.31 % | FAIL 96.45 % |
| menu | CLOSE 96.66 % | FAIL 93.31 % |
| day-empty | FAIL 80.23 % | CLOSE 96.89 % |
| directory | FAIL 94.88 % | FAIL 90.41 % |
| settings | FAIL 93.51 % | FAIL 89.26 % |
| dashboard | FAIL 92.78 % | FAIL 89.42 % |
| legal | FAIL 71.57 % | FAIL 66.39 % |

Screens: 2 of 26 pass (1 light, 1 dark). Flows: every step of the 3 flows runs on the port in both appearances. 0 of 26
checkpoints pass.

What fails, measured in the frames:
- **Text width** (every CLOSE and FAIL screen, every checkpoint but one): each text element is 1.2 to 2.3 dp wider or narrower.
  Left edges and heights match. React Native 0.63 draws hinted, whole-pixel glyph advances and 0.88 draws linear ones
  ([mappings/text.md](../mappings/text.md), PORT-LOG entries 14 and 17). It is a known difference of the two engines. The port
  stays idiomatic and does not emulate the old engine, a maintainer decision. Whether the judge should treat it differently is
  issue #639, a policy question, not done.
- **Keyboard inset** (`new-person` 03-name-typed): with the emulator's hardware keyboard, the port's modal rises by the
  navigation bar's 24 dp. React Native 0.63 ignored keyboards under 60 dp (system-bars.05). A known difference.

Fixed on the way (PORT-LOG entries 11 to 19): the app exiting at start (tab `backBehavior` default), header bars (tab
`headerShown` default), every modal closing the app (`InteractionManager` removed in 0.88, vendored react-native-modal), a
helper view under its parent's background (negative `zIndex`), modals under the navigation bar, and the window height
(0.63 left out both bars).

Planted defects ([DEFECTS.md](DEFECTS.md), run 50333197996): **14 of 16 caught** by the pre-registered rule, 2 missed (d07 is a
no-op on its screen, d12 fails by ink outside its region). The faithful port passes only `export`, so on 12 screens a defect adds
to an existing text-width failure; on the one passing screen 1 of 1 is caught. Two earlier defect runs are void (PORT-LOG 20, 21).

## 22 Dec 2026: three port fixes on stock React Native

Run 51013981440 (light, branch of this change): **4 of 13 screens, 0 of 13 checkpoints** (the 18 Dec ledger run: 1 of 13, 0 of 13).

- The status-bar strip (PORT-LOG 24, system-bars.04): the pixel_6 mask is 48 dp and the bar 48.76 dp, so two rows of the strip
  are compared ([#898](https://github.com/farisbasha/rewrite-anything/issues/898)), and the port drew the window colour there:
  about 2160 px of ink on every screen and checkpoint. So text width was not the only cause on 18 Dec. The port now draws each
  screen's `StatusBar backgroundColor` under the bar.
- `ventilation` passes: the countdown's `defaultProps` (its accessibility label), which React 19 ignores (PORT-LOG 25, modules.13).
- The search field's text inset (PORT-LOG 26, text.03).

Everything else that fails is text width (text.01) and, on `new-person` 03-name-typed, the keyboard inset (system-bars.05).

## 22 Dec 2026: React Native built from source with 0.63's text rules

The port now builds React Native 0.88.2 from source with
[`patches/react-native+0.88.2.patch`](../../../examples/coronika-expo/patches/react-native+0.88.2.patch), which restores four
React Native 0.63 Android behaviours, each citing its 0.63 source (PORT-LOG 27, PREREG amendment 2, mappings/text.md text.01
and text.04, system-bars.05). This reverses the 18 Dec decision not to emulate the old engine. What a reader gets either way:

| port | light screens | light checkpoints | dark screens | dark checkpoints | run |
|---|---|---|---|---|---|
| stock React Native 0.88.2 + the three fixes above | 4 / 13 | 0 / 13 | not run | not run | [51013981440](https://github.com/farisbasha/rewrite-anything/actions/runs/51013981440) |
| built from source with the patch | 13 / 13 | 13 / 13 | 13 / 13 | 13 / 13 | [51027535699](https://github.com/farisbasha/rewrite-anything/actions/runs/51027535699) light, [51027556472](https://github.com/farisbasha/rewrite-anything/actions/runs/51027556472) dark |

Both patched runs on branch `rn-expo/rn063-text`: no waiver, no mask beyond the registered system bars, thresholds unchanged, noise floor measured (original
against itself: 100 % ink, 0 px clusters, nothing unstable). Lowest ink 99.35 % (`tip-not-feeling-well`, dark). Planted defects
on the patched port: 14 of 16 caught, every screen judgeable ([DEFECTS.md](DEFECTS.md), run 51027577529). The ledger run from
`main` decides the pack's status, not these branch runs.

## Text width without the patch (issue #639)

React Native 0.63 draws text with hinted, whole-pixel glyph advances and React Native 0.88 with linear ones, so every text
element of the port is 1.2 to 2.3 dp wider or narrower than the original's while left edges and heights match
([mappings/text.md](../mappings/text.md), PORT-LOG entries 14 and 17). No application or Expo setting changes it, and the port
did not emulate the old engine until 22 Dec. The judge counts it: the ledger run from `main`
([50351291496](https://github.com/farisbasha/rewrite-anything/actions/runs/50351291496)) fails, and the pack stays
experimental. Whether the judge should allow for a documented text-engine change is
[issue #639](https://github.com/farisbasha/rewrite-anything/issues/639), a policy question nobody has decided.

## The text-box waiver is off (19 Dec 2026)

The ledger run's report lists the judge's built-in waiver `text-box-rule`, with a reason that named SwiftUI. It was not a pack
setting: every app report carried it. The rule lets a text element pass the frame check when its origin and height match but
its width differs, because React Native reports a stretched text box and SwiftUI, Compose or Flutter the glyph box. Here both
sides are React Native, so that reason does not hold, and the rule only hid four text elements of the text-width difference
above (day-empty 1, overview 2, menu 1, all narrower in the port). The config now sets `"textBoxRule": false`.

Re-scored from the counts in the ledger report (run 50351291496), with the same scoring code: the four elements count as off.
overview keeps 18 of 22 elements within 2 dp (0.82, the close line is 0.8) and stays CLOSE; menu keeps 12 of 13 and stays
CLOSE; day-empty was already FAIL; export, the one passing screen, had no such element. **No verdict changes: 1 of 13.** The
next ledger run will show it.

## Keyboard inset (restored by the patch since 22 Dec)

With the emulator's hardware keyboard, the stock port's modal on `new-person` 03-name-typed rises by the navigation bar's 24 dp.
React Native 0.63 ignored keyboards under 60 dp (system-bars.05); stock 0.88 does not. The patch restores the 60 dp threshold and
the checkpoint passes.

## Not covered

- Everything under "Not compared" in PREREG.md: the About and Welcome screens, the Splash screen, scrolling, the contacts import
  (a system dialog), the export files and the share sheet, scheduled notifications and taps on them, the running ventilation timer,
  other languages and RTL, font scale, rotation, iOS, a physical phone.
- The status-bar strip: the port shows the window's teal on every screen where the original showed each screen's background
  (system-bars.04). The driver masks the status bar, so no number shows it.
- Behaviour with a soft keyboard (the emulator has a hardware keyboard) and React Native 0.88's keyboard events in general.
- The push-notification, contacts and file wrappers (`src/notifications.js`, `importPersons.js`, `src/fs.js`) are built and
  bundled but not exercised by any screen or flow.
- A ledger run on `main` (needs this pull request and #630 merged).
