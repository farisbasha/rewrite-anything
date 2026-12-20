using Android.App;
using Android.Content;
using Android.Content.PM;
using Android.OS;
using Microsoft.Maui;
using Microsoft.Maui.Platform;

namespace Xappy
{
    // Was Xappy.Droid.MainActivity (FormsAppCompatActivity). MauiAppCompatActivity runs what OnCreate did by hand
    // (Forms.Init, LoadApplication, Essentials.Platform.Init) and switches from the splash theme to Maui.MainTheme. The
    // original's SplashActivity (a white screen for 1 s, then MainActivity) is not ported: a launch link skips it in the
    // original too, and the splash is not compared (PREREG.md).
    [Activity(
        Label = "Xappy",
        Icon = "@mipmap/icon",
        Theme = "@style/Maui.SplashTheme",
        MainLauncher = true,
        LaunchMode = LaunchMode.SingleTop,
        ConfigurationChanges = ConfigChanges.ScreenSize | ConfigChanges.Orientation | ConfigChanges.UiMode | ConfigChanges.ScreenLayout | ConfigChanges.SmallestScreenSize | ConfigChanges.Density)]
    // the proof's route hook, as in the original (examples/xappy-maui/original/original.patch), with the port's own scheme
    [IntentFilter(new[] { Intent.ActionView }, Categories = new[] { Intent.CategoryDefault, Intent.CategoryBrowsable }, DataScheme = "xappymaui")]
    public class MainActivity : MauiAppCompatActivity
    {
        internal static MainActivity Instance { get; private set; }

        protected override void OnCreate(Bundle savedInstanceState)
        {
            base.OnCreate(savedInstanceState);
            // the original sets the status bar to #fd7b38 before Forms starts
            Window?.SetStatusBarColor(Android.Graphics.Color.ParseColor("#fd7b38"));
            Instance = this;
            RwaRoute.Open(Intent?.Data);
        }
    }
}
