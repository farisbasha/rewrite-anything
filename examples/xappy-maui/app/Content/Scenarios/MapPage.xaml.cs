using System;
using System.Collections.Generic;
using Microsoft.Maui.ApplicationModel;
using Microsoft.Maui.Storage;
using Microsoft.Maui.Devices;
using Microsoft.Maui.ApplicationModel.DataTransfer;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Graphics;
using Microsoft.Maui.Controls.Maps;
using Microsoft.Maui.Maps;
using Microsoft.Maui.Controls.PlatformConfiguration.iOSSpecific;

namespace Xappy.Scenarios
{
    public partial class MapPage : ContentPage
    {
        private Thickness _safeInsets;

        public MapPage()
        {
            InitializeComponent();
            SetLocation();
        }

        protected override void OnAppearing()
        {
            base.OnAppearing();

            _safeInsets = On<Microsoft.Maui.Controls.PlatformConfiguration.iOS>().SafeAreaInsets();

            MainThread.BeginInvokeOnMainThread(() =>
            {
                AdditionalContent.HeightRequest = this.Height - MainContent.Height;
                InfoPanel.TranslationY = AdditionalContent.HeightRequest;

                var newPadding = InfoPanel.Padding;
                newPadding.Bottom = newPadding.Bottom + _safeInsets.Bottom;
                InfoPanel.Padding = newPadding;
            });
        }

        public void Handle_PanUpdated(object sender, PanUpdatedEventArgs e)
        {
            MainThread.BeginInvokeOnMainThread(() =>
            {
                switch (e.StatusType)
                {
                    case GestureStatus.Running:
                        InfoPanel.TranslationY = Math.Max(80, Math.Min(AdditionalContent.HeightRequest, InfoPanel.TranslationY + e.TotalY));
                        break;
                }
            });
        }

        void Handle_BackClicked(object sender, System.EventArgs e)
        {
            Shell.Current.Navigation.PopAsync();
        }

        public async void Handle_Clicked(object sender, EventArgs e)
        {
            var location = new Location(42.349344, -71.082504);
            var options = new MapLaunchOptions { Name = "Wired Puppy", NavigationMode = NavigationMode.Driving };
            await Microsoft.Maui.ApplicationModel.Map.OpenAsync(location, options);
        }

        void Handle_MapClicked(object sender, MapClickedEventArgs e)
        {

            MyMap.Pins.Add(
                 new Pin
                 {
                     Location = new Location(e.Location.Latitude, e.Location.Longitude),
                     Label = "Joe's Place"
                 }
                );
            DisplayAlert("Joe Says:", $"Last MapClick: {e.Location.Latitude}, {e.Location.Longitude}", "Thanks");
        }

        async void SetLocation()
        {
            MyMap.Pins.Add(
                 new Pin
                 {
                     Location = new Location(42.349344, -71.082504),
                     Label = "Wired Puppy"
                 }
                );

            try
            {
                var location = await Geolocation.GetLastKnownLocationAsync();

                if (location != null)
                {
                    Console.WriteLine($"Latitude: {location.Latitude}, Longitude: {location.Longitude}, Altitude: {location.Altitude}");
                    MyMap.MoveToRegion(MapSpan.FromCenterAndRadius(new Location(42.349344, -71.082504), Distance.FromMiles(0.1)));

                }
            }
            catch (FeatureNotSupportedException fnsEx)
            {
                // Handle not supported on device exception
            }
            catch (FeatureNotEnabledException fneEx)
            {
                // Handle not enabled on device exception
            }
            catch (PermissionException pEx)
            {
                // Handle permission exception
            }
            catch (Exception ex)
            {
                // Unable to get location
            }
        }
    }
}
