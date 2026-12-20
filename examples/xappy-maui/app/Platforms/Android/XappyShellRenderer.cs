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
            _drawerLayout = drawerLayout;
            _listener = new OkDescriptionListener(toolbar);
            _drawerLayout?.AddDrawerListener(_listener);
        }

        readonly AndroidX.DrawerLayout.Widget.DrawerLayout _drawerLayout;
        readonly OkDescriptionListener _listener;

        // Shell makes a toolbar and a tracker per page and disposes them; the listener goes with its tracker
        protected override void Dispose(bool disposing)
        {
            if (disposing)
            {
                _listener.Toolbar = null;
                if (_drawerLayout is { Handle: var handle } && handle != System.IntPtr.Zero)
                    _drawerLayout.RemoveDrawerListener(_listener);
            }
            base.Dispose(disposing);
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
        public OkDescriptionListener(Toolbar toolbar) => Toolbar = toolbar;

        public Toolbar Toolbar { get; set; }

        public void OnDrawerClosed(global::Android.Views.View drawerView) => Later();

        public void OnDrawerOpened(global::Android.Views.View drawerView) => Later();

        void Later()
        {
            var toolbar = Toolbar;
            if (toolbar == null || toolbar.Handle == System.IntPtr.Zero)
                return;
            toolbar.Post(() =>
            {
                if (Toolbar is { } t && t.Handle != System.IntPtr.Zero)
                    XappyShellToolbarTracker.KeepOk(t);
            });
        }

        public void OnDrawerSlide(global::Android.Views.View drawerView, float slideOffset) { }

        public void OnDrawerStateChanged(int newState) { }
    }
}
