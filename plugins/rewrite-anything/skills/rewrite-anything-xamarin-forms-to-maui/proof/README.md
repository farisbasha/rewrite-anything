# Proof

Xappy (Xamarin.Forms 5.0.0.2012 on classic Xamarin.Android 11.1, MIT, pinned in [PREREG.md](PREREG.md)) against its
.NET MAUI 10 port ([`examples/xappy-maui/app`](../../../examples/xappy-maui/app)) on the hosted Android emulator (API 34
`google_apis` x86_64, pixel_6), `android-proof.yml`, the original built in the job by
`examples/xappy-maui/original/build-original.sh`.

Status: experimental. The ledger run from `main` fails on one screen, settings, whose cause is in the judge's Android
driver (below); the judge change is open for review (#895).

## Result

Ledger run [51017540446](https://github.com/farisbasha/rewrite-anything/actions/runs/51017540446) from `main`
(`f82277a0`, 22 December 2026, light, all screens, noise floor on, three flows; ledger entry
`xamarin-forms-to-maui/2026-12-22-51017540446`), report [proof-report.v0.json](proof-report.v0.json): **fail** by the
pre-registered criterion (13 of 13 screens and 11 of 11 checkpoints). **12 of 13 screens pass, 1 fails; 11 of 11 flow
checkpoints pass.** Noise floor of the original (3 captures per screen): worst ink 98.93 % and worst cluster 1948 px²,
both on todo-add, worst frame 0 pt; every other screen 100 % and 0 px². The earlier ledger run (50743397124, 21
December, port of PORT-LOG entry 58) passed 11 of 13. The branch run of the same port (51001749190) had the same
numbers per screen.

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
| settings | fail | 99.70 % | 20 px² | 21 of 21 |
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

### The screen that does not pass

- **settings fails on the element match, not on the pixels** (ink 99.70 %). The cause is in the judge's Android driver,
  not in the port (PORT-LOG entry 62): it drops a page that another full-screen page covers and takes the earlier one in
  uiautomator's list to be in front. Xamarin.Forms adds a modal after the page it covers, so in the original the driver
  keeps the hidden Style Guide page (21 elements) and drops the Settings modal on screen. The change that orders such
  pages by the application's view tree is a judge change, open for review: issue #894, pull request #895. No waiver; the
  port is not changed for it. Offline, with that change, the settings frames of both apps match 11 of 11 within 2 pt
  (PORT-LOG entry 62). A branch run of this port with #895 on top (51007958952, not a ledger run, PORT-LOG entry 68)
  passed 13 of 13 screens and 11 of 11 checkpoints.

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
