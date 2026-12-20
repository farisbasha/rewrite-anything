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

## Turned into rules

## Not turned into rules
