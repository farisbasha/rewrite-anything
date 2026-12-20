using System;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Graphics;

namespace Xappy.Services
{
    public static class SettingsService
    {
        public static void UseTabs(BindableObject context)
        {
            Shell.SetFlyoutBehavior(Shell.Current, Microsoft.Maui.Controls.FlyoutBehavior.Disabled);
            //Shell.SetTabBarIsVisible(context, true);
        }

        public static void UseFlyout(BindableObject context)
        {
            Shell.SetFlyoutBehavior(Shell.Current, Microsoft.Maui.Controls.FlyoutBehavior.Flyout);
            //Shell.SetTabBarIsVisible(context, false);
        }
    }
}
