# Proof

Xappy (Xamarin.Forms 5.0.0.2012 on classic Xamarin.Android 11.1, MIT, pinned in [PREREG.md](PREREG.md)) against its
.NET MAUI 10 port ([`examples/xappy-maui/app`](../../../examples/xappy-maui/app)) on the hosted Android emulator (API 34
`google_apis` x86_64, pixel_6), `android-proof.yml`, the original built in the job by
`examples/xappy-maui/original/build-original.sh`.

Status: experimental. The numbers below are from a hosted run of the port branch, not from `main`; only a ledger run from
`main` can make the pack verified.

## Result

Run [50701157857](https://github.com/farisbasha/rewrite-anything/actions/runs/50701157857) (port commit `bba9a9c0`,
noise floor on, three flows), report [proof-report.v0.json](proof-report.v0.json): **fail** by the pre-registered
criterion (13 of 13 screens and 11 of 11 checkpoints). **11 of 13 screens pass, 1 CLOSE, 1 fail; 11 of 11 flow checkpoints
pass.** Noise floor of the original (3 captures per screen): worst ink 100 %, worst cluster 0 px², worst frame 0 pt.

| Screen | Verdict | Ink | Largest cluster | Elements missing |
|---|---|---|---|---|
| working-file | pass | 99.88 % | 3 px² | 0 of 21 |
| controls | pass | 99.61 % | 0 | 0 of 15 |
| control-stacklayout | pass | 98.50 % | 0 | 0 of 16 |
| control-button | pass | 98.52 % | 0 | 0 of 16 |
| scenarios | pass | 100 % | 0 | 0 of 18 |
| todo | pass | 100 % | 0 | 0 of 15 |
| todo-add | pass | 99.48 % | 33 px² | 0 of 5 |
| product-details | pass | 99.42 % | 0 | 0 of 7 |
| onboarding | CLOSE | 99.25 % | 263 px² | (no labelled elements) |
| settings | fail | 99.63 % | 20 px² | 21 of 21 |
| resources | pass | 99.84 % | 0 | 0 of 2 |
| about | pass | 100 % | 0 | 0 of 8 |
| login | pass | 99.49 % | 33 px² | 0 of 5 |

| Flow | Checkpoints |
|---|---|
| todo-add-item | 5 of 5 pass |
| control-gallery | 3 of 3 pass |
| scenario-product | 3 of 3 pass |

The first complete run of the port (run 50664371195) passed 0 of 13 screens; [PORT-LOG.md](PORT-LOG.md) has each
finding between it and this run, and the rules they became.

### The two screens that do not pass

- **settings fails on the element match, not on the pixels** (ink 99.63 %). The settings page is a modal. Xamarin.Forms
  draws it in the activity's window, and the original's uiautomator dump lists the Style Guide page behind it (21
  elements: "OK", "Style Guide", "Colors", the swatches); MAUI shows a modal in a dialog window of its own, whose dump lists
  the modal. The comparator looks for the 21 hidden elements in the port. Nothing in the port can list a page it hides; the
  screen stays failing (PORT-LOG entries 22 and 56, `defaults.07`). No waiver and no change to the judge.
- **onboarding is CLOSE**: one 263 px² cluster at the edge of the slide's image (px 369,1885, 179 x 27). The original
  draws the carousel in the content window from 128 px with the CarouselView at -2 px; the port is edge to edge with its
  RecyclerView from 126 px, and the image drifts from 0 to -2 px down the screen. The cause is not shown; it is left open
  (PORT-LOG entry 55).
- control-stacklayout passes at 98.50 %, the threshold itself.

## Planted defects

**14 of 15 caught** (run 50705902749); d15 changed no pixel and is missed: [DEFECTS.md](DEFECTS.md).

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
