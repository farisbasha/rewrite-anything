# Proof

Xappy (Xamarin.Forms 5.0.0.2012 on classic Xamarin.Android 11.1, MIT, pinned in [PREREG.md](PREREG.md)) against its
.NET MAUI 10 port ([`examples/xappy-maui/app`](../../../examples/xappy-maui/app)) on the hosted Android emulator (API 34
`google_apis` x86_64, pixel_6), `android-proof.yml`, the original built in the job by
`examples/xappy-maui/original/build-original.sh`.

Status comes from the proof ledger, not from this file.

## Result

Ledger run [51047935493](https://github.com/farisbasha/rewrite-anything/actions/runs/51047935493) from `main`
(`a56b1382`, 22 December 2026, light, all screens, noise floor on, three flows; ledger entry
`xamarin-forms-to-maui/2026-12-22-51047935493`), report [proof-report.v0.json](proof-report.v0.json), the entry's
`report.json` byte for byte: **pass** by the pre-registered criterion (13 of 13 screens and 11 of 11 checkpoints). **13 of
13 screens pass; 11 of 11 flow checkpoints pass.** Noise floor of the original (3 captures per screen): worst ink 100 %,
worst cluster 0 px², worst frame 0 pt. One waiver, the built-in text-box rule. The ledger runs before it: 50743397124
(21 December, 11 of 13) and 51017540446 (22 December, 12 of 13, settings failing on the judge's page order).

| Screen | Verdict | Ink | Largest cluster | Elements missing |
|---|---|---|---|---|
| working-file | pass | 99.88 % | 3 px² | 0 of 21 |
| controls | pass | 99.62 % | 0 | 0 of 15 |
| control-stacklayout | pass | 99.93 % | 0 | 0 of 16 |
| control-button | pass | 99.98 % | 0 | 0 of 16 |
| scenarios | pass | 100 % | 0 | 0 of 18 |
| todo | pass | 100 % | 0 | 0 of 15 |
| todo-add | pass | 99.48 % | 33 px² | 0 of 5 |
| product-details | pass | 99.81 % | 0 | 0 of 7 |
| onboarding | pass | 99.73 % | 28 px² | (no labelled elements) |
| settings | pass | 99.70 % | 20 px² | 0 of 11 |
| resources | pass | 99.84 % | 0 | 0 of 2 |
| about | pass | 100 % | 0 | 0 of 8 |
| login | pass | 99.51 % | 33 px² | 0 of 5 |

| Flow | Checkpoints |
|---|---|
| todo-add-item | 5 of 5 pass |
| control-gallery | 3 of 3 pass |
| scenario-product | 3 of 3 pass |

The first complete run of the port (run 50664371195) passed 0 of 13 screens; [PORT-LOG.md](PORT-LOG.md) has each
finding between it and this run, and the rules they became.

### settings

settings failed the first two ledger runs on the element match, not on the pixels. The cause was in the judge's Android
driver (PORT-LOG entry 62): it dropped a page that another full-screen page covers and took the earlier one in
uiautomator's list to be in front. Xamarin.Forms adds a modal after the page it covers, so the driver kept the hidden
Style Guide page (21 elements) and dropped the Settings modal on screen. The judge change that orders such pages by the
application's view tree, reviewed twice, is #895 (issue #894); the port was not changed for it and no waiver was added.

## Planted defects

**14 of 15 caught** (run 50705902749, and again on the port of this result in run 51002849419); d15 changed no pixel and
is missed: [DEFECTS.md](DEFECTS.md).

## Not covered

- Everything under "Not compared" in PREREG.md: `latest-news` and the blog detail, About > Contributors, `conversation`,
  the map, `photo-gallery`, `other-login`; so the original's one custom renderer (`PressableViewRenderer`) and its one
  effect (`TouchEffect`) are ported but judged by no screen or flow.
- The splash activity, the flyout's animation, scrolling below the first viewport, long-press, sharing, rotation, the dark
  themes, font scale, other languages, the dual-screen layouts, iOS and Windows, a physical phone.
- Only the first slide of onboarding and the first viewport of each screen.
- The layout managers of `layout.03` are checked on Grid and StackLayout as Xappy uses them; FlexLayout and
  AbsoluteLayout keep MAUI's placement.
- One application. A second one of this pair is its own pull request; a Xamarin.Forms application without the Material
  visual and with more custom renderers would be a good one.
