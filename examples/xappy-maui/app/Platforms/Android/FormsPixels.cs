using System;
using Android.Views;
using Microsoft.Maui;
using Microsoft.Maui.Graphics;
using AView = Android.Views.View;

namespace Xappy.Platforms.Android
{
    // How a view's frame in dp becomes pixels. Xamarin.Forms 5 (VisualElementTracker.UpdateLayout, both branches) converted
    // the origin and the size separately, each rounded up (ContextExtensions.ToPixels is Math.Ceiling(dp * density)):
    //   x = ceil(X * d), y = ceil(Y * d), width = ceil(Width * d), height = ceil(Height * d)
    // then measured the view exactly at that size and laid it out at (x, y, x + width, y + height). .NET MAUI 10
    // (ViewHandlerExtensions.PlatformArrangeHandler, ContextExtensions.ToPixels(Rect)) rounds up the four edges instead,
    // so the width is ceil(Right * d) - ceil(Left * d), one pixel less whenever the fractions of origin and size add up
    // past a pixel. At 2.625 px/dp a view at -1 dp, 413.43 dp wide is 1086 px wide in Xamarin.Forms and 1085 px in MAUI.
    // Relayout lays a view out again at its MAUI frame with the Xamarin.Forms rounding; the dp frames stay MAUI's.
    internal static class FormsPixels
    {
        public static void Relayout(IView child)
        {
            // the view the parent holds: the wrapper (shadow, clip, border, a Material text field's container) when
            // there is one, as PlatformArrange lays out ToPlatform()
            if (child.Handler is not IPlatformViewHandler handler || (handler.ContainerView ?? handler.PlatformView) is not AView view)
                return;
            var context = handler.MauiContext?.Context;
            var frame = child.Frame;
            if (context?.Resources?.DisplayMetrics is not { } metrics || frame.Width < 0 || frame.Height < 0)
                return;
            // ContextExtensions.SetupMetrics read DisplayMetrics.Density
            double density = metrics.Density;
            int x = Up(frame.X, density), y = Up(frame.Y, density);
            int width = Math.Max(0, Up(frame.Width, density)), height = Math.Max(0, Up(frame.Height, density));
            if (view.Left == x && view.Top == y && view.Width == width && view.Height == height)
                return;
            view.Measure(AView.MeasureSpec.MakeMeasureSpec(width, MeasureSpecMode.Exactly),
                AView.MeasureSpec.MakeMeasureSpec(height, MeasureSpecMode.Exactly));
            view.Layout(x, y, x + width, y + height);
        }

        // (int)(float)Math.Ceiling(dp * density), as UpdateLayout cast ToPixels' float
        static int Up(double dp, double density) => (int)(float)Math.Ceiling(dp * density);
    }
}
