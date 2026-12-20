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
    // default ("Open navigation drawer", "Navigate up"). The flyout button's ActionBarDrawerToggle also took "OK" as its
    // open-drawer description in Xamarin.Forms (UpdateLeftBarButtonItem, openId) and MAUI's takes
    // nav_app_bar_open_drawer_description, which the toggle puts back every time the drawer closes. The port keeps the
    // original's description in both places.
    public class XappyShellRenderer : ShellRenderer
    {
        protected override IShellToolbarTracker CreateTrackerForToolbar(Toolbar toolbar) =>
            new XappyShellToolbarTracker(this, toolbar, ((IShellContext)this).CurrentDrawerLayout);
    }

    public class XappyShellToolbarTracker : ShellToolbarTracker
    {
        public XappyShellToolbarTracker(IShellContext shellContext, Toolbar toolbar, AndroidX.DrawerLayout.Widget.DrawerLayout drawerLayout)
            : base(shellContext, toolbar, drawerLayout)
        {
            drawerLayout?.AddDrawerListener(new OkDescriptionListener(toolbar));
        }

        protected override void UpdateToolbarIconAccessibilityText(Toolbar toolbar, Shell shell)
        {
            base.UpdateToolbarIconAccessibilityText(toolbar, shell);
            KeepOk(toolbar);
        }

        internal static void KeepOk(Toolbar toolbar)
        {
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

    // DrawerLayout calls its listeners last-added first, so the toggle's description comes after this listener's call;
    // the description is put back once the toggle is done
    class OkDescriptionListener : Java.Lang.Object, AndroidX.DrawerLayout.Widget.DrawerLayout.IDrawerListener
    {
        readonly Toolbar _toolbar;

        public OkDescriptionListener(Toolbar toolbar) => _toolbar = toolbar;

        public void OnDrawerClosed(global::Android.Views.View drawerView) => _toolbar.Post(() => XappyShellToolbarTracker.KeepOk(_toolbar));

        public void OnDrawerOpened(global::Android.Views.View drawerView) => _toolbar.Post(() => XappyShellToolbarTracker.KeepOk(_toolbar));

        public void OnDrawerSlide(global::Android.Views.View drawerView, float slideOffset) { }

        public void OnDrawerStateChanged(int newState) { }
    }
}
