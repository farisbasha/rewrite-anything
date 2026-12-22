# Port log: xamarin-forms-to-maui

Written while porting Xappy (`examples/xappy-maui/app`). Each entry: what happened, the evidence, what I did.

## What I read

- `harness/contrib/pack-app.md`, `docs/android.md`, `docs/flows.md`, `packs/react-native-to-expo/` and
  `packs/android-views-to-compose/` (app proofs with old toolchains on hosted runners).
- The original at `9298c62d`: `Xappy/Xappy` (shared project), `Xappy/Xappy.Android` (activities, renderer, resources).
- Xamarin.Forms 5.0.0 sources (MIT, github.com/xamarin/Xamarin.Forms, tag `5.0.0`): `Xamarin.Forms.Core/BoxView.cs`,
  `Xamarin.Forms.Platform.Android/Forms.cs` (`GetNamedSize`), `Renderers/ShellToolbarTracker.cs`,
  `Xamarin.Forms.Material.Android/*` (Material renderers, `MaterialColors.cs`, `Resources/values/styles.xml`).
- .NET MAUI 10 sources (MIT, github.com/dotnet/maui, branch `release/10.0.1xx-sr13`):
  `src/Core/src/Platform/Android/Resources/values/styles.xml`, `src/Core/src/Fonts/FontManager.Android.cs`,
  `src/Controls/src/Core/Compatibility/Android/FontNamedSizeService.cs`, `src/Core/src/Handlers/ViewHandlerExtensions.Android.cs`,
  `src/Core/src/Platform/Android/WrapperView.cs`, `src/Core/src/Handlers/Button/ButtonHandler.Android.cs`.
- Microsoft Learn, "Layout behavior changes from Xamarin.Forms" (learn.microsoft.com/dotnet/maui/migration/layouts).

## Log

1. **Toolchain.** The port builds on the hosted Ubuntu runner with .NET SDK 10.0.405 and the `maui-android` workload
   (`examples/xappy-maui/build.sh`); a stock template first (run 50402189063), the port from run 50662004078 on. Compile
   errors came back one batch per hosted run (runs 50658743680 to 50661378796).
2. **One project instead of two.** The shared .NET Standard project and the Xamarin.Android head became one
   `net10.0-android` project (`UseMaui`, `SingleProject`); `MainActivity` is a `MauiAppCompatActivity`, `MainApplication`
   creates `MauiProgram.CreateMauiApp()`, which replaces `Forms.Init`, `FormsMaps.Init`, `FormsMaterial.Init` and
   `DualScreenService.Init`. `Application.MainPage` became `CreateWindow`.
3. **Namespaces.** 128 files: the XAML namespace `http://xamarin.com/schemas/2014/forms` became
   `http://schemas.microsoft.com/dotnet/2021/maui`; `using Xamarin.Forms` became `Microsoft.Maui.Controls` (+ `Graphics`);
   `Xamarin.Essentials` became `Microsoft.Maui.ApplicationModel`, `.Storage`, `.Devices`; implicit usings on, which brings
   `Thickness`, `GridLength` and `FlyoutBehavior` (now in `Microsoft.Maui`).
4. **Fonts.** `[assembly: ExportFont(..., Alias = "FontAwesome")]` and `"Fabric"` became `ConfigureFonts` with the same
   aliases; the font files are `MauiFont` items.
5. **Images.** Resizetizer.NT's `SharedImage` items became `MauiImage` items with the same base sizes. MAUI image names
   must be lower-case letters, digits and underscores: `xamarin-forms-ui.svg` is renamed `xamarin_forms_ui.svg` at build
   time and the flyout header refers to `xamarin_forms_ui.png`.
6. **Libraries without a MAUI build.** Xamanimation 1.3.0 targets Xamarin.Forms only: the eight classes the original uses
   are vendored (MIT) with the namespace changes. Xamarin.CommunityToolkit's `StateLayout` became the .NET MAUI Community
   Toolkit's `StateContainer` (a string state key instead of `LayoutState`, the key as the attached `StateView.StateKey` on
   the state's view, no `AnimateStateChanges`); `TouchEffect` (an effect) became `TouchBehavior`. Lottie became SkiaSharp's
   `SKLottieView`, which reads `login.json` as a MAUI asset. `TwoPaneView` moved to `Microsoft.Maui.Controls.Foldable`.
   `MessagingCenter` is internal in .NET MAUI 10: the to-do list's "AddItem" message goes through the MVVM Toolkit's
   `WeakReferenceMessenger`.
7. **APIs that changed shape.** `Color.R/G/B/A` became `Red/Green/Blue/Alpha`; `Color.Default` became `null`;
   `Color.FromHex` became `Color.FromArgb`, `ToHex()` became `ToArgbHex(true)`; `Color.Accent` (the theme's `colorAccent`
   on Android) is the original's `#fd7b38`; `Device.*` became `MainThread`, `DeviceInfo`, `Launcher`, `Dispatcher`; maps'
   `Position` became `Location`; `OSAppTheme` became `AppTheme`, which XAML reaches through the Essentials namespace;
   `CarouselPage` and `Menu` are gone (the gallery's labels keep their names as strings).
8. **The renderer.** `PressableViewRenderer` (a `VisualElementRenderer` with `[assembly: ExportRenderer]`) became
   `PressableViewHandler`, a `ContentViewHandler` that subscribes to the native touch in `ConnectHandler` and unsubscribes
   in `DisconnectHandler`, registered with `ConfigureMauiHandlers`.
9. **A custom layout.** The control gallery's `GridLayout` (a `Layout<View>` overriding `OnMeasure` and `LayoutChildren`)
   became a `Layout` with an `ILayoutManager`. Its arithmetic is unchanged; Xamarin.Forms measured children without
   margins (`MeasureFlags.None`) and placed them with `Layout(bounds)` (no margin), MAUI's `Measure` and `Arrange` include
   margins, so the manager takes them out and puts them back.
10. **Visual="Material".** `VisualMarker.Material` does not exist in MAUI (compile error in run 50660531780); the XAML
    `Visual="Material"` still parses through MAUI's visual type converter once a type is registered with
    `[assembly: Visual("Material", ...)]`.
11. **Launch check** (run 50662004078, `LAUNCH.md`): 13 of 13 routes open. In the port's own screenshots the Style Guide's
    colour swatches had no colour block: Xamarin.Forms' `BoxView` asks for 40 x 40 when it has no size request
    (`BoxView.OnSizeRequest`), MAUI's asks for nothing. `FormsBoxViewHandler` gives a BoxView without a width or height
    request 40 on that side, as a measure (a Fill BoxView still stretches).
12. **Capitals.** The toolbar action read "Add" and the buttons "Button" where Xamarin.Forms' AppCompat theme drew
    capitals through the text appearances of buttons and action-menu items. MAUI's `Maui.MainTheme.Base` sets
    `android:textAllCaps` to false for the whole theme, which overrides the text appearances. The port's theme
    (`XappyTheme`) sets it to `@null`.
13. **Entry and Editor font size.** An Entry or Editor without a font size used the platform's `EditText` text size in
    Xamarin.Forms (`GetNamedSize(NamedSize.Default)` returns `TextAppearance.Widget.EditText`, 18 sp); MAUI uses
    `FontManager.DefaultFontSize` (14 sp) for any unset size. Named sizes (`Large`, `Small` ...) are the same in both
    (`FontNamedSizeService` was carried over). The implicit Entry and Editor styles set 18.
14. **Material entry and editor.** Xamarin.Forms' `MaterialEntryRenderer` and `MaterialEditorRenderer` drew a Material
    Components filled text field (a `TextInputLayout`, style `Widget.MaterialComponents.TextInputLayout.FilledBox`, the
    placeholder as floating hint, colours from `MaterialColors`). MAUI ships no Material visual. `MaterialEntryHandler` and
    `MaterialEditorHandler` subclass MAUI's handlers, so every Entry and Editor mapping still applies to the edit text; under
    `Visual="Material"` they create a `TextInputEditText` in the text field's themed context and ask for a container
    (`NeedsContainer`), in which the text field is put around the edit text. The colour rules are `MaterialColors`'s.

15. **First complete comparison** (run 50664371195, kept as it came out): 0 of 13 screens pass (2 CLOSE: onboarding,
    about); worst ink 69.45 % (controls). The findings point at four causes common to every screen, below.
16. **Layout defaults.** List rows were 5 to 6 dp shorter and the gaps between cards smaller: MAUI changed Xamarin.Forms'
    default `Grid.RowSpacing` and `ColumnSpacing` (6), `StackLayout.Spacing` (6) and `Frame.Padding` (20) to 0. The
    implicit styles from Microsoft's migration page bring them back (`Styles/Global.xaml`).
17. **The toolbar.** The navigation button's description was "Open navigation drawer" / "Navigate up" in the port and "OK"
    in the original: Xamarin.Forms 5's `ShellToolbarTracker.UpdateToolbarIconAccessibilityText` used Android's "OK" string
    unless an experimental flag was set, MAUI made the flag's behaviour the default. `XappyShellRenderer` overrides the
    tracker. The toolbar title was 2 to 3 dp wider: MAUI's `MaterialToolbar` draws it with
    `TextAppearance.MaterialComponents.Headline6` (letter spacing); the theme's `toolbarStyle` gives it AppCompat's title
    appearance again, and `actionMenuTextAppearance` the action items'.
18. **Buttons in capitals, again.** `textAllCaps` set back to `@null` in the activity theme fixed the toolbar actions but
    not the buttons (run 50669395373: "Add to Cart" against "ADD TO CART"): MAUI creates its buttons in its own
    `MauiMaterialContextThemeWrapper`, which keeps MAUI's value. The implicit Button styles ask for `TextTransform="Uppercase"`.
19. **Second comparison** (run 50669395373): 2 pass (resources, about), 2 CLOSE (todo, onboarding). login showed the
    launcher: the port closed on that screen, the first one under the Material visual set in code.
20. **CollectionView cells.** The gallery's Views and Pages cards were 60 dp high in the port and filled their 135 dp cell in
    the original: Xamarin.Forms' Android `ItemContentView.OnLayout` lays the item over the whole cell, whatever its options
    and size request; MAUI arranges it by its options. The two CollectionViews use a copy of the card with Fill and no
    height request (`CellTemplate`); the GridLayout above still uses the original card, whose size its own measure reads.
21. **The Material visual from XAML was not seen.** `Visual="Material"` in XAML gives MAUI's internal marker
    `VisualMarker.MaterialVisual` (its converter registers it while assembly scanning is off, the default), not the port's
    type, so todo-add drew MAUI's plain entries; the check now accepts either by name.
22. **Modal pages.** Settings is pushed with `Shell.PresentationMode="ModalAnimated"`. Xamarin.Forms drew a modal page in
    the activity's own window, over the page under it, which stays in the accessibility tree (21 elements of the Style Guide
    in the original's hierarchy). MAUI shows a modal page in its own window (a dialog fragment): only the modal's elements
    are there. Not fixable without changing how MAUI presents modals.

23. **Third comparison** (run 50677562978, with the Material text field fix: `TextInputLayout` measured its edit text with
    `LinearLayout.LayoutParams` and closed the app on plain `ViewGroup.LayoutParams`): login draws (95.8 %), 2 pass, 2
    CLOSE, flows 0 of 11 checkpoints (each checkpoint fails like its screen).
24. **Size requests inside the padding.** The gallery's layout cards were 200 x 60 in the port and 216 x 76 in the original;
    the flyout header lost its picture. Xamarin.Forms' `Layout.GetSizeRequest` applies `WidthRequest`/`HeightRequest`
    (`VisualElement.GetSizeRequest`) to the area inside the padding and adds the padding after; MAUI's request is the whole
    size. Every Layout with both a size request and padding gets the padding added (cards 216 x 76, flyout header 206,
    footer 140, photo drawer 212).
25. **`VisualElement.Layout(bounds)`.** The original's `GridLayout` placed each card with `Layout(bounds)`, which sets the
    frame as given; MAUI's `Arrange` sizes the child by its requests and options inside the rectangle (cards 60 dp high in
    72 dp cells). `GridLayout` sets the frame to the cell after arranging.
26. **Frame content inset.** Frame content sat 1.2 dp further in: MAUI's `Frame.CrossPlatformMeasure`/`Arrange` add the
    1 dp `BorderWidth` to the padding when `BorderColor` is set; Xamarin.Forms' renderer used the padding alone.
    `FormsFrameRenderer` measures and arranges the content at the padding.
27. **CollectionView item spacing.** Grid cells were 10 dp smaller and 5 dp further in: Xamarin.Forms'
    `SpacingItemDecoration` gave an item the spacing only towards the previous row or column, MAUI's gives half of it on
    all four sides and moves the RecyclerView padding in by the same half. `FormsItemSpacing` puts the Xamarin.Forms
    decoration back.
28. **Buttons.** Buttons were 84 x 36 against 88 x 48: Xamarin.Forms' `AppCompatButton` took
    `android:Widget.Material.Button` (minimum 88 x 48 dp, padding 12/10 dp from `btn_default_mtrl_shape`,
    `sans-serif-medium`), MAUI's `MaterialButton` has no minimum, 14/10 padding and the regular face. The implicit button
    styles give the 12/10 padding; the minimums and the face first went into the styles too and are now set on the
    platform view by `FormsButtonHandler` (entry 35). Under the Material visual Xamarin.Forms used
    `XamarinFormsMaterialButton` (16/8 dp padding, at least 88 x 36, 2 dp elevation, Material letter spacing). A left icon
    stayed at the start padding in Xamarin.Forms (`ButtonLayoutManager`, `alignIconWithText` false) and sits next to the
    text in MAUI (`IconGravityTextStart`): Default-visual buttons get `IconGravityStart`.
29. **Settings.** The status bar was blue over the settings page: the original coloured its one window in
    `MainActivity.OnCreate`, MAUI's modal dialog window takes `colorPrimaryDark` from `Maui.MainTheme.NoActionBar`, which the
    app now redefines with the status bar colour. The "Default" theme card was checked in the port only: Xamarin.Forms'
    `RadioButtonGroupController.AddRadioButton` never checked a button added after the group's `SelectedValue`, MAUI's
    does; the binding is `OneWayToSource`. Plain radio buttons were 14 sp against 18: Xamarin.Forms gave a RadioButton
    without a size `GetNamedSize(Default)`, Android's `textAppearanceMedium`.
30. **Drawer button description after the drawer closed.** "Open navigation drawer" came back on the flow checkpoints:
    Xamarin.Forms built the drawer toggle with "OK" as its open description, MAUI with
    `nav_app_bar_open_drawer_description`, and the toggle sets it each time the drawer closes. A drawer listener puts "OK"
    back.
31. **Open: product details card.** The first card is drawn at opacity 0.9 in the port and opaque in the original. Three
    Xamanimation `AnimateProgressDouble` behaviours drive its scale and opacity from the scroll position; at scroll 0 the
    last one sets 0.9 in the vendored code. Why the original ends at 1 is not found yet.

32. **Fourth comparison** (run 50682299257, entries 24 to 30): 4 pass (working-file, scenarios, resources, about), 4
    CLOSE (control-stacklayout 98.22 %, control-button 98.39 %, todo 99.67 %, onboarding 98.98 %), settings 99.11 % ink but
    failed on the modal's hierarchy (entry 22). Flows: 1 of 11 checkpoints; the port closed after every flyout tap.
33. **The drawer listener outlived its toolbar.** Shell makes a toolbar and tracker per page and disposes them; the
    listener of entry 30 still posted to the disposed toolbar when the drawer closed, which closed the app. The tracker
    now removes its listener when it is disposed, and the listener checks the toolbar.
34. **Gallery cards 216 wide.** With the size request of entry 24 the `GridLayout` made 216 dp cells: it took the child's
    minimum to be its request. Xamarin.Forms' `TemplatedView.OnSizeRequest` does not measure the content of a ContentView or
    Frame that has both size requests and returns an empty minimum, to which `Layout.GetSizeRequest` adds the padding; the
    port's measure does the same for such children.
35. **Buttons, second pass.** A 48 dp `MinimumHeightRequest` overrode the product page's CSS `height: 44`, which
    Xamarin.Forms let win, and its `sans-serif-medium` applied where the original's buttons had a font size and so the
    regular face (`ButtonRenderer.UpdateFont` uses `Font.ToTypeface()` for anything but `Font.Default`). The minimums and
    the face are set on the platform view in `FormsButtonHandler` instead, as the native style did, and only for the default
    font. Default-visual buttons get `BorderDrawable`'s 2 dp corners.
36. **Material text fields 6.5 dp low.** `Xamarin.Forms.Visual.Material` 5.0.0.2012 depends on material-components-android
    1.2.1, whose `Widget.MaterialComponents.TextInputEditText.FilledBox` pads the edit text 12 dp at the sides, 28 above and
    12 below; MAUI 10 brings 1.12 (16, 24, 10). `MaterialTextInput` sets the 1.2.1 paddings.
37. **Onboarding dots at the start.** Xamarin.Forms' `IndicatorViewRenderer` (a LinearLayout) centred its dots; MAUI's
    `MauiPageControl` sets no gravity. The IndicatorView mapper centres them.
38. **Switch text.** The original's hierarchy has "ON" on the switch: AppCompat 1.2's `SwitchCompat` put its on/off text in
    the accessibility node on every API level, later versions only below API 30. `FormsSwitchAccessibility` adds it.

39. **Fifth comparison** (run 50685377054, entries 32 to 38): 4 pass (working-file, scenarios, resources, about), 7
    CLOSE, controls and settings fail. All three flows now run to the end; 3 of 11 checkpoints match.
40. **Product card at 0.9 opacity** (entry 31): the vendored Xamanimation was taken from the repository's main branch,
    which has commit f5dc75e7 (April 2021, "Set Target to Min/Max value when progress is lower"). The original uses the
    1.3.0 package, published 8 August 2019 from commit 64ab2e94, where `AnimateProgressDouble` leaves the target alone
    outside its range. The second opacity behaviour (0.9 to 0 between 320 and 400) therefore set 0.9 at scroll 0 in the
    port only. The vendored files are now the 64ab2e94 ones; the other differences are namespaces only.
41. **Gallery icons 1 dp larger.** The icon asks for 32 dp in a 1* column of (184 - 6) / 6 dp. Xamarin.Forms'
    `Layout.LayoutChildIntoBoundingRegion` cut a child to its cell; MAUI's `LayoutExtensions.ComputeFrame` keeps the
    desired size of a child that is not Fill. The icon fills its column and keeps its height.
42. **Sixth comparison** (run 50688727995, entries 40 and 41): the product card is opaque again; controls 94.05 %; the
    button face, corners and the login shadow had not changed.
43. **Why the button face did not hold** (diagnostic run 50691633612, a log line per `ApplyForms`): `IsSet(FontSize)`
    turns true once MAUI has read the default size, so after the first mapping every button counted as having a size and
    got the regular face. A size equal to the default (14) now counts as none. `MaterialButton.CornerRadius` read 0:
    MAUI had replaced the button's background with its own ripple and gradient drawables (`MauiRippleDrawableExtensions`),
    rounded by MAUI's default 4 dp, so `FormsButtonHandler` sets the corners on those drawables.
44. **Seventh comparison** (run 50692843289, entries 42 and 43 and the `GridLayout` change below): 5 pass (controls
    now passes at 98.81 %), 7 CLOSE, settings fails; flows 5 of 11 checkpoints.
45. **`GridLayout` and exact size requests.** A card asking for 76 dp was measured by MAUI as 200 px, 76.19 dp, which
    grew the layout row by 0.4 dp. Xamarin.Forms did not measure such a card (entry 34); the layout takes the requests.
    The same holds for buttons: `VisualElement.GetSizeRequest` returned a height request as it was, MAUI reads back whole
    pixels (44 dp as 44.19), so `FormsButtonHandler.GetDesiredSize` returns the request.
46. **Toolbar items 8 dp narrower.** The original's manifest has no `android:supportsRtl`; the port's template had it.
    Without it Android runs the app in RTL compatibility mode (`View.isRtlCompatibilityMode`), where a view's left and
    right padding win over start and end: AppCompat's `abc_action_menu_item_layout` gives toolbar items `paddingLeft/Right`
    8dip over the 12 dp `paddingStart/End` of `Widget.AppCompat.ActionButton` (same in AppCompat 1.2.0 and 1.7.0). The
    port's manifest drops the attribute; this applies to every view.
47. **Login button shadow.** The Material button's 2 dp elevation cast nothing: MAUI's gradient drawable has a transparent
    stroke and `GradientDrawable.getOutline` reports alpha 0 when stroke and fill alpha differ. The button gets an outline
    with MDC's 4 dp corners (`mtrl_btn_corner_radius`).
48. **Switch 48 dp high.** MAUI's `SwitchCompat` takes the Material Components theme's `switchStyle`
    (`Widget.MaterialComponents.CompoundButton.Switch`, minimum width and height `minTouchTargetSize`); the original's
    AppCompat theme gave `Widget.AppCompat.CompoundButton.Switch`, without them. The switch mapper clears the minimums.
49. **FlexLayout margins count twice.** The share icon of the product page sat 15 dp further left: MAUI's `FlexLayout`
    adds a child's margin as the flex item's margin and also measures the child with `IView.Measure`, which includes
    it (`AddFlexItem`, `SelfSizing`); Xamarin.Forms measured without it. Children of a FlexLayout carry half the
    original's margin, which gives the original's positions and gaps.
50. **Icon spacing in pixels.** The WATCH text sat 3 dp right: Xamarin.Forms' `ButtonRenderer` made its
    `ButtonLayoutManager` with `maintainLegacyMeasurements`, which set `CompoundDrawablePadding` to the spacing in pixels
    (10 px); MAUI converts it to dp. Default-visual buttons get the pixel value.
51. **Eighth comparison** (run 50695093346, entries 46 to 50): 8 pass (working-file, controls, scenarios, todo,
    todo-add, resources, about, login); CLOSE: control-stacklayout 98.29 %, control-button 98.39 %, product-details
    97.68 %, onboarding 99.25 % with one 263 px² cluster; settings fails. Flows 9 of 11 checkpoints.
52. **Ninth comparison** (run 50695794022, button requests from entry 45, entry 50, corners on MAUI's drawables):
    product-details passes at 99.38 %; the scenario-product flow passes 3 of 3. control-button and control-stacklayout
    stay at 98.39 % and 98.29 %; flows 10 of 11 checkpoints.
53. **Button corners still round.** In the ninth run the transparent button of the control pages still drew MAUI's
    4 dp corners, the original's `ButtonRenderer` 2 dp ones. MAUI puts its layers in an `InsetDrawable` inside the
    `RippleDrawable` (`MauiRippleDrawableExtensions.UpdateMauiRippleDrawableBackground`), which the corner walk of
    entry 43 did not enter; it now goes through drawable wrappers too.
54. **Labels one pixel off centre.** In control-stacklayout the card title sits 1 px lower and the row chevrons 2 to
    3 px to the right in the port, every one a child that is not Fill. Xamarin.Forms placed such a child with
    `Layout.LayoutChildIntoBoundingRegion`, which truncates the aligning offset to whole units (`(int)(diff * 0.5)`)
    and cuts the child to its cell; MAUI's `LayoutExtensions.ComputeFrame` keeps the exact offset. The port registers
    an `ILayoutManagerFactory` (`FormsLayoutManagers.cs`) whose Grid and stack managers let MAUI's managers arrange and
    then move each child that is not Fill to where Xamarin.Forms put it.
55. **Onboarding cluster.** The 263 px² cluster is the second page's image edge: the original draws the carousel in
    the content window from 128 px, CarouselView at -2 px; the port is edge to edge, its RecyclerView from 126 px. The
    image drifts from 0 to -2 px down the screen. A scale from rounding the -1 dp margins is likely but not shown;
    left open (contrib.pack.22).
56. **Settings fails on the hierarchy.** Both captures show the same settings modal (ink 99.11 %). The original's
    uiautomator dump lists the Style Guide page behind the modal ("OK", "Style Guide", "Colors", the colour swatches),
    which Xamarin.Forms keeps in the same window; MAUI shows the modal in a dialog window of its own, and its dump
    lists the modal. The comparator looks for the 21 elements of the page behind in the port and does not find them.
    Nothing in the port can make it list a page that is hidden; the state stays failing (contrib.pack.23).
57. **Tenth comparison** (run 50698426308, entries 53 and 54): 11 of 13 pass; control-stacklayout at 98.50 % and
    control-button at 98.52 % now pass, both with every element in place. Onboarding stays CLOSE (entry 55), settings
    fails (entry 56). All three flows pass, 11 of 11 checkpoints. control-stacklayout passes at the threshold itself.
58. **Registered run** (50701157857, port `bba9a9c0`, noise floor on): the same verdicts as entry 57, 11 of 13 screens and
    11 of 11 checkpoints; the original against itself differed in nothing (ink 100 %, 0 px², 0 pt).
59. **Planted defects** (50705902749): 14 of 15 caught. d04's first plant closed the app (`DEFECTS.md`); d15 changed no
    pixel and is missed.

60. **Ledger run from main** (50743397124, 21 December, main `97d2baa6`, the port of entry 58): fail, the same verdicts
    as entry 58. 11 of 13 screens pass, onboarding CLOSE (263 px²), settings fails (21 of 21 elements missing); 11 of 11
    flow checkpoints; noise floor 0.
61. **Onboarding: pixel rounding.** Diagnostic run 50983904484 (branch only: raw uiautomator dumps and
    `dumpsys activity top` of both apps on settings and onboarding). The original's carousel is 1086 x 2215 px at
    (-2, -2) of its page and the slide's image 1092 x 2221; the port's are 1085 x 2214 and 1091 x 2220. The dp frames are
    the same (Margin -1 on both). Xamarin.Forms' `VisualElementTracker.UpdateLayout` rounds up the origin and the size
    each (`ToPixels` is `Math.Ceiling(dp * density)`), MAUI's `PlatformArrangeHandler` rounds up the four edges:
    ceil(413.43 x 2.625) = 1086, but ceil(412.43 x 2.625) - ceil(-2.625) = 1085. Under `AspectFill` the 1 px narrower image
    is scaled 0.1 % less, which moves the lower half of the picture up by 1 to 2 px: the 263 px² cluster. The same rule
    draws a 1 dp separator 3 px high in the original and 2 px in the port (control pages, every property row). Entry 55's
    open cause. `FormsPixels.Relayout` lays each child out again with the Xamarin.Forms rounding, from the Grid and stack
    managers, the Frame handler, a new ContentView handler and `GridLayout`.
62. **Settings: the driver keeps the wrong page.** Same diagnostic run. In the original's dump the Shell page and the
    Settings modal are siblings of one ViewGroup, both [0,128][1080,2337], the modal second; in the view tree the modal
    (`Platform_ModalContainer`) is the later child of `PlatformRenderer`, so it is drawn on top. The Android driver
    (`dropCovered`) takes the earlier of two such pages to be the front one, which holds for react-native-screens (it lists
    the front-most screen first; diagnostic run 50989303323 on the Streaks Expo port) and drops the Xamarin.Forms modal.
    The 21 "missing" elements are the hidden Style Guide page; entries 22 and 56 took this for something the port could
    not close. Ordering the pages by the view tree is a judge change: issue #894, pull request #895 (open, labelled
    judge-change). Offline, the original's and the port's settings frames then match 11 of 11 within 2 pt.
63. **Settings: two differences the dumps showed in the port.** The theme cards' inner grid (`Margin="4"`,
    `WidthRequest="100"`, Fill, in a 100 dp Frame) was [53,316] px in the port and [64,306] in the original: Xamarin.Forms'
    `TemplatedView.LayoutChildren` placed the content with `LayoutChildIntoBoundingRegion`, where a Fill child takes the
    area less its margin (92 dp at 4), and MAUI's `ComputeFrame` centres a Fill child that has an explicit width (100 dp at
    0). The Frame handler and the ContentView handler now place their content with the layout.03 arithmetic. The three
    cards also carried the description "Microsoft.Maui.Controls.Grid": MAUI's `RadioButton.UpdateSemantics` gives a
    templated radio button its content's `ToString()`; Xamarin.Forms 5's had none. `FormsRadioButtonAccessibility` takes
    that generated description away.
64. **First run with entries 61 and 63** (50989150101): 6 of 13 pass. `Relayout` laid out the handler's platform view;
    a view with a wrapper (a Material text field's container, a shadow or clip) is held by its parent through the wrapper,
    so the wrapper kept MAUI's frame and the inner view moved inside it (fields and separators gone, cards stretched).
    `Relayout` now lays out `ContainerView` when there is one, as `PlatformArrange` does.
65. **Quick run** (50995839470, no noise floor, no flows): 12 of 13 pass. control-stacklayout 99.93 % (was 98.50 %),
    control-button 99.98 %, onboarding passes at 99.73 % (28 px²), product-details 99.81 %; settings fails as in
    entry 62.
66. **Theme card circle 1 dp left** (diagnostic run 50999529697 on the port of entry 65): the 18 dp circle grid at the end
    of the card's 92 dp cell sat at 256 px in the port and 259 in the original. MAUI's desired size of an 18 x 18 grid is
    its measure read back in whole pixels (18.67 dp); Xamarin.Forms' `VisualElement.GetSizeRequest` returned the request,
    18 (layout.04). The layout.03 placement takes a size request as the desired size.
67. **Registered-style run on the branch** (51001749190, noise floor on, three flows): 12 of 13 screens pass, 11 of 11
    flow checkpoints, noise floor 0 (ink 100 %, 0 px², 0 pt). settings fails on the hierarchy only (ink 99.70 %, 21 of 21
    elements missing, entry 62). Planted defects on the same port (51002849419): 14 of 15 caught, d15 missed as in
    entry 59.

68. **Port and judge change together** (branch only, not a ledger run: 51007958952, the port of entry 67 with pull
    request #895 on top): 13 of 13 screens pass, 11 of 11 flow checkpoints, noise floor 0. settings: 0 of 11 elements
    missing, ink 99.70 %. The other twelve screens have entry 67's numbers.
69. **Ledger run from main** (51017540446, 22 December, main `f82277a0` with entries 61 to 66, light, noise floor on,
    three flows; ledger entry `xamarin-forms-to-maui/2026-12-22-51017540446`): fail. 12 of 13 screens pass, settings
    fails on 21 of 21 elements (entry 62), 11 of 11 flow checkpoints. Per screen the same numbers as entry 67. Noise floor:
    the original's three todo-add captures differed (worst ink 98.93 %, cluster 1948 px²); every other screen 0.

70. **Ledger run from main after the judge change** (51047935493, 22 December, main `a56b1382` with #895, light, noise
    floor on, three flows; ledger entry `xamarin-forms-to-maui/2026-12-22-51047935493`): pass. 13 of 13 screens, 11 of
    11 flow checkpoints, noise floor 0; settings 0 of 11 elements missing, ink 99.70 %. The port is that of entry 69.

## Turned into rules

- project.01: from entry 2
- project.02: from entry 3
- project.03: from entry 4
- project.04: from entry 5
- project.06, project.07, project.08, project.09: from entries 6 and 7
- libraries.01, libraries.02, libraries.03, libraries.05: from entry 6
- libraries.04: from entries 6, 31 and 40
- renderers.01: from entry 8
- renderers.06: from entries 9 and 25
- renderers.02: from entries 10 and 21
- renderers.03: from entry 14
- renderers.04, renderers.05: from entry 6
- defaults.01: from entry 16
- defaults.02: from entry 11
- defaults.03: from entry 13
- defaults.04: from entries 12 and 18
- defaults.05: from entries 17 and 30
- defaults.06: from entry 20
- defaults.07: from entries 22, 29, 56 and 62
- layout.01: from entry 24
- layout.02: from entry 34
- layout.03: from entries 25, 41 and 54
- layout.04: from entry 45
- layout.05: from entry 49
- layout.06: from entry 26
- layout.07: from entry 27
- layout.08: from entry 46
- layout.09: from entries 61 and 64
- layout.10: from entry 63
- layout.04 (size requests in the layout.03 placement): from entry 66
- controls.01: from entries 28, 35, 43, 50 and 53
- controls.02: from entries 28 and 47
- controls.03: from entry 36
- controls.04: from entry 37
- controls.05: from entries 38 and 48
- controls.06: from entry 29
- controls.07: from entries 30 and 33
- controls.08: from entry 63

## Not turned into rules

- Entry 1 (the port's toolchain) is the build script's setup, not a mapping: `examples/xappy-maui/build.sh`.
- Entries 15, 19, 23, 32, 39, 42, 44, 51, 52, 57, 60, 65, 67, 68, 69 and 70 are comparison results, not findings.
- Entry 62's cause was in the judge, not in the port: issue #894, fixed by pull request #895.
- Entry 29's status bar colour: the original coloured its window in its own `MainActivity.OnCreate`; that is this
  application's code, carried over as it was.
- Entry 55 (onboarding cluster): its cause is shown in entry 61 and became layout.09.
