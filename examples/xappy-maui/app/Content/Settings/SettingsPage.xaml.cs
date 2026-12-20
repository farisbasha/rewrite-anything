using System;
using System.Collections.Generic;

using Microsoft.Maui.Controls;
using Microsoft.Maui.Graphics;
using Microsoft.Maui.Controls.Xaml;
using Xappy.Services;
using Xappy.Domain.Global;


namespace Xappy.Content.Settings
{
    public partial class SettingsPage : ContentPage
    {
        public SettingsPage()
        {
            InitializeComponent();
        }

        void Handle_CloseClicked(object sender, System.EventArgs e)
        {
            //awaiting this causes a crash in android
            Shell.Current.Navigation.PopModalAsync();
        }

        void Handle_Clicked_2(object sender, System.EventArgs e)
        {
            Application.Current.Resources["CurrentTheme"] = Application.Current.Resources["BaseStyle"];
        }

        void Handle_Clicked_3(object sender, System.EventArgs e)
        {
            Application.Current.Resources["CurrentTheme"] = Application.Current.Resources["SecondaryShell"];
        }

        void RadioButton_CheckedChanged(System.Object sender, Microsoft.Maui.Controls.CheckedChangedEventArgs e)
        {
            OSAppTheme val = (OSAppTheme)((RadioButton)sender).Value;
            if (App.Current.UserAppTheme == val)
                return;

            App.Current.UserAppTheme = val;
        }
    }
}
