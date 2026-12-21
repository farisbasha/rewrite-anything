---
when: phase=scaffold|port|fix, mode=app
level: must
check: review
evidence: examples/xappy-maui/app (Xappy.csproj, MauiProgram.cs, Platforms/Android), Xamarin.Forms 5.0.0 sources, .NET MAUI release/10.0.1xx-sr13 sources, all opened; runs 50658743680 to 50662004078
---
# Project, startup and APIs

One .NET MAUI project replaces the shared project and the platform heads. Most of the shared code carries over after a
namespace pass; these are the places where it does not.

| id | Xamarin.Forms 5 | .NET MAUI 10 | Why |
|---|---|---|---|
| project.01 | a .NET Standard shared project plus a Xamarin.Android head (`MainActivity : FormsAppCompatActivity`, `Forms.Init`, `LoadApplication`) | one `net10.0-android` project (`UseMaui`, `SingleProject`); `MainActivity : MauiAppCompatActivity`, `MainApplication : MauiApplication`, `MauiProgram.CreateMauiApp()` with `UseMauiApp<App>()` | Every `*.Init` call of the head (`FormsMaps`, `FormsMaterial`, `DualScreenService`, Essentials) becomes a builder call (`UseMauiMaps`, `UseFoldable` ...) or nothing. |
| project.02 | `xmlns="http://xamarin.com/schemas/2014/forms"`, `using Xamarin.Forms`, `using Xamarin.Essentials` | `xmlns="http://schemas.microsoft.com/dotnet/2021/maui"`, `Microsoft.Maui.Controls` + `Microsoft.Maui.Graphics`, Essentials split into `Microsoft.Maui.ApplicationModel`, `.Storage`, `.Devices`; turn implicit usings on | `Thickness`, `GridLength`, `FlyoutBehavior` moved to `Microsoft.Maui`, `FlexBasis` to `Microsoft.Maui.Layouts`; implicit usings bring them. XAML that names Essentials types (`AppTheme`) needs `clr-namespace:Microsoft.Maui.ApplicationModel;assembly=Microsoft.Maui.Essentials`. |
| project.03 | `[assembly: ExportFont("fa-solid-900.ttf", Alias = "FontAwesome")]` with the font as `EmbeddedResource` | `MauiFont` items and `ConfigureFonts(f => f.AddFont("fa-solid-900.ttf", "FontAwesome"))` | Keep every alias: XAML uses the alias as `FontFamily`. |
| project.04 | Resizetizer.NT `SharedImage` (`BaseSize` kept) | `MauiImage` with the same `BaseSize` | MAUI image names must be lower-case letters, digits and underscores (they become Android resource names): rename a file like `xamarin-forms-ui.svg` and its `Source`. |
| project.05 | `Application.MainPage = new AppShell()` | `protected override Window CreateWindow(IActivationState s) => new Window(new AppShell())` | `MainPage` is obsolete; the window owns the root page. |
| project.06 | `MessagingCenter.Subscribe/Send` | `WeakReferenceMessenger` (CommunityToolkit.Mvvm) with a message type | `MessagingCenter` is internal in .NET MAUI 10. |
| project.07 | `Color.R/G/B/A`, `Color.Default`, `Color.FromHex`, `ToHex()`, `Color.Accent` | `Red/Green/Blue/Alpha`, `null`, `Color.FromArgb`, `ToArgbHex(true)`, the theme's accent colour written out | `Color.Accent` was the Android theme's `colorAccent`; MAUI has no accent colour. |
| project.08 | `Device.BeginInvokeOnMainThread`, `Device.StartTimer`, `Device.OpenUri`, `Device.RuntimePlatform`, `Device.Info.ScaledScreenSize` | `MainThread.BeginInvokeOnMainThread`, `Dispatcher.StartTimer`, `Launcher.OpenAsync`, `DeviceInfo.Platform`, `DeviceDisplay.MainDisplayInfo` (width / density) | `Device` is obsolete; same behaviour. |
| project.09 | `Xamarin.Forms.Maps` `Position`, `Pin.Position`, `MapClickedEventArgs.Position` | `Microsoft.Maui.Controls.Maps` with `Location` everywhere | Same values, renamed type. Keep the original's `com.google.android.maps.v2.API_KEY` meta-data. |
