# Launch check of the port (contrib.pack-app.05)

The port alone, on the registered device (hosted emulator API 34 `google_apis` x86_64, pixel_6, light), every registered
route opened by its launch link `xappymaui://<route>`. Config: `port-check/rewrite-anything.config.json` (the port on both
sides, built by `port-check/build-port-as-original.sh`; the original neither built nor captured). Only the port's
screenshots were looked at.

| Run | Port commit | Result |
|---|---|---|
| 50662004078 | `xamarin-maui/port` after "StateContainer without animate flag" | 13 of 13 open and stay in front; every screen settles (100 % against itself) |

| Route | Opens | Seen on the port |
|---|---|---|
| `/working-file` | yes | Style Guide: colour swatches, text styles |
| `/controls` | yes | UI Controls gallery: layouts, views, pages |
| `/controls/control?control=StackLayout&template=StackLayoutControlTemplate` | yes | card template, property list |
| `/controls/control?control=Button&template=` | yes | the same page for Button |
| `/scenarios` | yes | scenario list with chevrons |
| `/scenarios/todo` | yes | six mock items, toolbar action |
| `/scenarios/todo/add` | yes | New Item form |
| `/scenarios/productdetails` | yes | guitar photo, price, three buttons, description |
| `/scenarios/onboarding` | yes | first slide, page indicator |
| `/working-file/settings` | yes | theme cards, visual radio buttons, navigation switch |
| `/resources` | yes | one centred label |
| `/about` | yes | version list |
| `/scenarios/login` | yes | login form |

Fixed after the run, before the first comparison, from these port screenshots and the platforms' sources (PORT-LOG entries):
the colour swatches had no colour block (Xamarin.Forms' 40 x 40 BoxView default), the toolbar action and buttons were not in
capitals (MAUI's theme-wide `textAllCaps`), entries used 14 sp text (MAUI's default font size).
