---
when: phase=plan|port, mode=app
level: should
check: review
evidence: NuGet package metadata (target frameworks) of the packages named, opened 20 December 2026; examples/xappy-maui/app/Xappy.csproj
---
# Libraries

| id | Xamarin.Forms 5 package | .NET MAUI 10 | Why |
|---|---|---|---|
| libraries.01 | Xamarin.CommunityToolkit 1.x | CommunityToolkit.Maui 16.0.0 (the last for net10; 17 needs net11) | Pin the major that targets your MAUI version. |
| libraries.02 | Com.Airbnb.Xamarin.Forms.Lottie (`AnimationView Animation="x.json"`) | SkiaSharp.Extended.UI.Maui (`SKLottieView Source="x.json"`, `RepeatCount="-1"`), the file as a `MauiAsset` | The Lottie file moves from Android assets to the app package. |
| libraries.03 | Xamarin.Forms.DualScreen (`TwoPaneView`) | Microsoft.Maui.Controls.Foldable, `UseFoldable()` | Same control and properties. |
| libraries.04 | Xamanimation 1.3.0 | no MAUI build: copy the classes the app uses (MIT) from the commit the package was published from (64ab2e94 for 1.3.0, not the main branch) and change the namespaces | Keep its licence next to the copy. The main branch has later changes: commit f5dc75e7 sets `AnimateProgressDouble`'s target to its end value outside the range, which left Xappy's product card at opacity 0.9 (run 50692843289). A copy of a package is a copy of that version. |
| libraries.05 | Refractored.MvvmHelpers, AsyncAwaitBestPractices, Octokit, Newtonsoft.Json | unchanged (.NET Standard 2.0) | .NET Standard libraries without Xamarin.Forms references run as they are. |
