# Planted defects

15 defects, fixed in [PREREG.md](PREREG.md) and [`examples/xappy-maui/defects.json`](../../../examples/xappy-maui/defects.json)
before the port. Each one is built into the port alone (`RWA_DEFECT=<id>`, `examples/xappy-maui/app/Defects.cs`), and only
the screen it touches is proved. Scored by `scripts/android-defects.mjs`: a catch needs the screen to fail **and** a reason
naming the element or a diff cluster in the listed region.

Run: hosted run [50705902749](https://github.com/farisbasha/rewrite-anything/actions/runs/50705902749) (21 December 2026),
on the port of the registered proof run 50701157857.

| Defect | Screen | What | Result | Why missed | Ink | Evidence |
|---|---|---|---|---|---|---|
| d01-primary-swatch | working-file | ThemePrimary swatch filled with ThemeDark | caught |  | 94.16 | diff cluster 40376 px² at 16,179 149x39 dp |
| d02-text-styles-case | working-file | Text Styles heading written Text styles | caught |  | 99.48 | 1 RN element(s) missing in the native hierarchy: "Text Styles"; the port has "Text styles"; diff cluster 106 px² at 117,673 1x20 dp; diff cluster 106 px² at 115,673 1x20 dp |
| d03-layouts-order | controls | Frame before StackLayout | caught |  | 98.85 | 2 element(s) more than 2 pt off: "StackLayout" d=208, "Frame" d=208; diff cluster 144 px² at 247,190 14x2 dp; diff cluster 143 px² at 247,203 14x2 dp |
| d04-views-heading-size | controls | Views heading one text style smaller | caught |  | 84.96 | 8 element(s) more than 2 pt off: "Views" d=5.300000000000001, "ActivityIndicator" d=5.300000000000011, "Editor" d=5.300000000000011, "Button" d=5.399999999999977 |
| d05-button-case | control-stacklayout | template button text not in capitals | caught |  | 98.12 | ink match 98.12% < 98.5%, mostly in "BUTTON" (23 %, the port has "Button" there); 1 RN element(s) missing in the native hierarchy: "BUTTON"; the port has "Button"; diff cluster 61 px² at 94,533 4x9 dp |
| d06-switch-off | control-stacklayout | CascadeInputTransparent switch off | caught |  | 97.24 | ink match 97.24% < 98.5%, mostly in "ON" (47 %, the port has "OFF" there); largest diff cluster 776 px² > 150 px² at [992,2228 38x50] px, mostly in "ON" (100 %, the port has "OFF" there); flat surface in the wrong colour: 473 px² of background or card fill differ from the original by more than the flat-colour tolerance, mostly in "ON" (100 %, the port has "OFF" there) |
| d07-scenario-order | scenarios | Conversational above Map | caught |  | 98.68 | 2 element(s) more than 2 pt off: "Map" d=61.30000000000001, "Conversational" d=61.30000000000001; diff cluster 29 px² at 120,188 0x11 dp; diff cluster 29 px² at 120,250 0x11 dp |
| d08-no-chevron | scenarios | no chevron on To Do List | caught |  | 99.92 | diff cluster 93 px² at 388,557 8x8 dp |
| d09-item-text | todo | second item named Second Item | caught |  | 99.9 | 1 RN element(s) missing in the native hierarchy: "Second item"; the port has "Second Item"; diff cluster 2 px² at 77,192 0x1 dp |
| d10-no-add | todo | ADD toolbar item missing | caught |  | 99.77 | 1 RN element(s) missing in the native hierarchy: "ADD"; ink colour differs in 1 element(s) by more than 64 levels: "ADD" #FFFFFF in the original, not found in the port (background there: moved, changed or gone); diff cluster 57 px² at 385,72 3x9 dp |
| d11-placeholder | todo-add | description placeholder Notes | caught |  | 99.24 | 1 RN element(s) missing in the native hierarchy: "Description"; the port has "Notes"; diff cluster 54 px² at 90,234 3x11 dp; diff cluster 35 px² at 80,236 1x12 dp |
| d12-price | product-details | price $1,299 | caught |  | 99.38 | diff cluster 19 px² at 182,392 3x5 dp; diff cluster 16 px² at 170,392 3x5 dp; diff cluster 12 px² at 176,402 3x1 dp |
| d13-watch-colour | product-details | WATCH button filled with the ADD TO CART colour | caught |  | 91.95 | ink match 91.95% < 98.5%, mostly in "WATCH" (95 %); largest diff cluster 92326 px² > 150 px² at [98,1272 888x108] px, mostly in "WATCH" (100 %); flat surface in the wrong colour: 85541 px² of background or card fill differ from the original by more than the flat-colour tolerance, mostly in "WATCH" (100 %) |
| d14-indicator | onboarding | second indicator dot selected | caught |  | 99.16 | diff cluster 354 px² at 183,842 5x14 dp; diff cluster 324 px² at 204,842 3x14 dp; diff cluster 237 px² at 178,842 3x14 dp |
| d15-entry-underline | todo-add | Material entry handler without its filled background | missed | The plant changed no pixel: its capture is identical to the faithful port's. The page's implicit `Entry` style sets `BackgroundColor` white, and that white is still drawn behind the text field once the handler drops the filled box colour, so the field looks the same. A defect the screen cannot show; kept as registered. | 99.48 | todo-add passed (ink 99.48%) |

**14 of 15 caught.**

## Notes

- An earlier defect run, 50701185758 on the same port, caught 13: d04 was not judged because the planted build closed on
  start. Its plant read the smaller style with `Application.Current.Resources["TextSubHead"]`, and MAUI's
  `ResourceDictionary` indexer does not reach a style two merged dictionaries deep (`ContainsKey` checks the inner
  dictionary only), so it threw `KeyNotFoundException`. The plant now uses `TryGetValue`, which does what PREREG.md
  registered; d15 was missed in both runs.
- d14's screen, onboarding, is already CLOSE without a defect (a 263 px² cluster at the image's edge, README.md); d14
  counts as caught because its own clusters lie in its registered region, the indicator's, away from that one.
