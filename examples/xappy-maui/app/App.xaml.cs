using System;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Graphics;
using Microsoft.Maui.Controls.Xaml;
using Xappy.Content.Settings;
using Xappy.Domain.Global;

namespace Xappy
{
    public partial class App : Application
    {
        public static double ScreenWidth
        {
            get
            {
                // Xamarin.Forms Device.Info.ScaledScreenSize: the display size in device-independent units
                var d = Microsoft.Maui.Devices.DeviceDisplay.MainDisplayInfo;
                return d.Width / d.Density;
            }
        }

        public App()
        {
            InitializeComponent();

            DependencyService.Register<AppModel>();
        }

        // MAUI: the root page belongs to a Window (Application.MainPage is obsolete)
        protected override Window CreateWindow(Microsoft.Maui.IActivationState activationState) => new Window(new AppShell());

        protected override void OnStart()
        {
            // Handle when your app starts
        }

        protected override void OnSleep()
        {
            // Handle when your app sleeps
        }

        protected override void OnResume()
        {
            // Handle when your app resumes
        }

        public static Color LookupColor(string key)
        {
            try
            {
                Application.Current.Resources.TryGetValue(key, out var newColor);
                return (Color)newColor;
            }
            catch
            {
                return Colors.White;
            }
        }

        public static string AppTheme
        {
            get;set;
        }

    }
}
