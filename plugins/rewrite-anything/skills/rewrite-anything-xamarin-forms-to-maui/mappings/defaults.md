---
when: phase=port|fix, mode=app
level: must
check: rwa prove
evidence: Xamarin.Forms 5.0.0 sources (Xamarin.Forms.Core/BoxView.cs, Xamarin.Forms.Platform.Android/Forms.cs GetNamedSize, CollectionView/ItemContentView.cs, Renderers/ShellToolbarTracker.cs), .NET MAUI release/10.0.1xx-sr13 sources (Platform/Android/Resources/values/styles.xml, Fonts/FontManager.Android.cs, Compatibility/Android/FontNamedSizeService.cs, ShellToolbarTracker.cs), learn.microsoft.com/dotnet/maui/migration/layouts, all opened; Xappy runs 50664371195 and 50669395373
---
# Defaults that changed

The same XAML lays out differently in .NET MAUI where a default changed. Put the Xamarin.Forms default back once, in the
app's styles or a small handler, not screen by screen.

| id | Xamarin.Forms 5 (Android) | .NET MAUI 10 | Why |
|---|---|---|---|
| defaults.01 | `Grid.RowSpacing` and `ColumnSpacing` 6, `StackLayout.Spacing` 6, `Frame.Padding` 20 | 0; implicit styles `Grid` (6, 6), `StackLayout` (6), `Frame` (20), `ApplyToDerivedTypes="True"` | Microsoft's migration page lists the change; without them every list row of Xappy's Scenarios page sat 5 dp higher than the one before (run 50664371195). A view with its own `Style` does not get the implicit one: give that style the setter. |
| defaults.02 | a `BoxView` without a size request asks for 40 x 40 (`BoxView.OnSizeRequest`) | asks for nothing (zero height in a stack); a handler that adds 40 to each side without a request (`FormsBoxViewHandler`) | Colour swatches drawn as a BoxView with only a colour vanish. Do it in the measure, not with `HeightRequest`: a `Fill` BoxView must still stretch, and a style would override `HRule`'s 1 dp. |
| defaults.03 | an `Entry`, `Editor` or `SearchBar` without a font size: the platform's EditText size (`TextAppearance.Widget.EditText`, 18 sp) | 14 sp for every unset size (`FontManager.DefaultFontSize`); implicit `Entry` and `Editor` styles with `FontSize` 18 | Named sizes (`Large`, `Small` ...) resolve the same in both (`FontNamedSizeService` was carried over); only unset sizes differ. Labels and buttons were 14 sp in both. |
| defaults.04 | buttons and toolbar actions in capitals (AppCompat text appearances set `textAllCaps`) | `Maui.MainTheme.Base` sets `android:textAllCaps` false for the whole theme; the activity theme sets it to `@null` (toolbar actions) and the button styles `TextTransform="Uppercase"` | MAUI builds its buttons in its own context theme, which keeps `false`, so the theme item alone does not reach them (run 50669395373). |
| defaults.05 | Shell toolbar: navigation button described as Android's "OK", AppCompat title (`TextAppearance.Widget.AppCompat.Toolbar.Title`) | "Open navigation drawer" / "Navigate up", `MaterialToolbar` title with Material letter spacing; a `ShellRenderer` whose `ShellToolbarTracker` puts "OK" back, and `toolbarStyle` / `actionMenuTextAppearance` in the activity theme | Xamarin.Forms 5's tracker used "OK" unless an experimental flag was on; MAUI made the flag's behaviour the default. Labels the proof's element match and flows' selectors use. |
| defaults.06 | a `CollectionView` item fills its whole cell (`ItemContentView.OnLayout` ignores the item's options and size request) | the item is arranged in the cell by its options; give the item `Fill` and drop a fixed `HeightRequest` | Xappy's gallery cards (Start, 60 high) filled 135 dp cells in the original. If the same template is also used by a layout that reads its size request, keep a copy for the CollectionView. |
| defaults.07 | a modal page (`Shell.PresentationMode="ModalAnimated"`) drawn in the activity's window over the page below, which stays in the accessibility tree | a modal page in its own window | Known difference, not emulated: the element match finds the page below the modal only in the original (Xappy's Settings, 21 elements). The pixels match. |
