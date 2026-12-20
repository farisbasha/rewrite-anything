using Microsoft.Maui.Controls;
using Microsoft.Maui.Controls.Handlers.Compatibility;
using Microsoft.Maui.Controls.Platform.Compatibility;
using Toolbar = AndroidX.AppCompat.Widget.Toolbar;

namespace Xappy.Platforms.Android
{
    // .NET MAUI's Shell on Android is still a renderer (ShellRenderer, registered as Shell's handler); its toolbar is
    // driven by ShellToolbarTracker. Xamarin.Forms 5's tracker gave the toolbar's navigation button (the flyout button
    // and the back arrow) the description of Android's "OK" string unless the experimental accessibility flag was on
    // (Renderers/ShellToolbarTracker.cs, UpdateToolbarIconAccessibilityText); MAUI made that flag's behaviour the
    // default ("Open navigation drawer", "Navigate up"). The port keeps the original's description.
    public class XappyShellRenderer : ShellRenderer
    {
        protected override IShellToolbarTracker CreateTrackerForToolbar(Toolbar toolbar) =>
            new XappyShellToolbarTracker(this, toolbar, ((IShellContext)this).CurrentDrawerLayout);
    }

    public class XappyShellToolbarTracker : ShellToolbarTracker
    {
        public XappyShellToolbarTracker(IShellContext shellContext, Toolbar toolbar, AndroidX.DrawerLayout.Widget.DrawerLayout drawerLayout)
            : base(shellContext, toolbar, drawerLayout) { }

        protected override void UpdateToolbarIconAccessibilityText(Toolbar toolbar, Shell shell)
        {
            base.UpdateToolbarIconAccessibilityText(toolbar, shell);
            var context = toolbar.Context;
            var description = toolbar.NavigationContentDescription;
            if (context == null || description == null)
                return;
            // only MAUI's two defaults are replaced: an AutomationId or a flyout icon's own description stays
            if (description == context.GetString(Resource.String.nav_app_bar_open_drawer_description) ||
                description == context.GetString(Resource.String.nav_app_bar_navigate_up_description))
                toolbar.SetNavigationContentDescription(global::Android.Resource.String.Ok);
        }
    }
}
