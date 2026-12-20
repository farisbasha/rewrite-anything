using System;
using Android.Content;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Controls.Handlers.Compatibility;
using Microsoft.Maui.Graphics;
using Microsoft.Maui.Layouts;
using Microsoft.Maui.Platform;
using ARect = Android.Graphics.Rect;
using MeasureSpec = Android.Views.View.MeasureSpec;
using MeasureSpecMode = Android.Views.MeasureSpecMode;

namespace Xappy.Platforms.Android
{
    // Xamarin.Forms' Android FrameRenderer laid the content out at the frame's Padding. .NET MAUI's Frame insets the
    // content by its 1 dp border width as well whenever BorderColor is set (Frame.CrossPlatformMeasure and
    // CrossPlatformArrange add IBorderElement.BorderWidth to the padding). This renderer measures and arranges the
    // content at the padding alone, as the original did; everything else (border, corner, shadow, clip) stays MAUI's.
    public class FormsFrameRenderer : FrameRenderer
    {
        public FormsFrameRenderer(Context context) : base(context)
        {
        }

        protected override void OnMeasure(int widthMeasureSpec, int heightMeasureSpec)
        {
            if (Element is not IContentView frame || Context is null)
            {
                base.OnMeasure(widthMeasureSpec, heightMeasureSpec);
                return;
            }

            double width = ToDouble(widthMeasureSpec), height = ToDouble(heightMeasureSpec);
            var measure = frame.MeasureContent(frame.Padding, width, height);
            if (MeasureSpec.GetMode(widthMeasureSpec) == MeasureSpecMode.Exactly)
                measure.Width = width;
            if (MeasureSpec.GetMode(heightMeasureSpec) == MeasureSpecMode.Exactly)
                measure.Height = height;
            SetMeasuredDimension(
                (int)Math.Max(MinimumWidth, Context.ToPixels(measure.Width)),
                (int)Math.Max(MinimumHeight, Context.ToPixels(measure.Height)));
        }

        protected override void OnLayout(bool changed, int l, int t, int r, int b)
        {
            if (Element is not Frame frame || Context is null)
            {
                base.OnLayout(changed, l, t, r, b);
                return;
            }

            ((IContentView)frame).ArrangeContent(new Rect(0, 0, Context.FromPixels(r - l), Context.FromPixels(b - t)));
            ClipBounds = frame.IsClippedToBounds ? new ARect(0, 0, r - l, b - t) : null;
        }

        double ToDouble(int measureSpec) =>
            MeasureSpec.GetMode(measureSpec) == MeasureSpecMode.Unspecified
                ? double.PositiveInfinity
                : Context!.FromPixels(MeasureSpec.GetSize(measureSpec));
    }
}
