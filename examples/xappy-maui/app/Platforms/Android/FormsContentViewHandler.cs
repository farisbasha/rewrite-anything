using System;
using Microsoft.Maui;
using Microsoft.Maui.Graphics;
using Microsoft.Maui.Handlers;

namespace Xappy.Platforms.Android
{
    // A ContentView lays out its content as Xamarin.Forms' did: TemplatedView.LayoutChildren put the content with
    // Layout.LayoutChildIntoBoundingRegion in the padded area, and VisualElementTracker turned its frame into pixels with
    // the origin and size rounded up separately (FormsPixels). MAUI arranges the content with ComputeFrame and its
    // edge rounding. The handler keeps MAUI's ContentViewGroup and wraps its cross-platform layout: MAUI arranges first,
    // then the content is moved to the Xamarin.Forms frame and pixels.
    public class FormsContentViewHandler : ContentViewHandler
    {
        public override void SetVirtualView(IView view)
        {
            base.SetVirtualView(view);
            if (VirtualView is not null && PlatformView is not null)
                PlatformView.CrossPlatformLayout = new FormsContentLayout(VirtualView);
        }

        sealed class FormsContentLayout : ICrossPlatformLayout
        {
            readonly IContentView _view;

            public FormsContentLayout(IContentView view) => _view = view;

            public Size CrossPlatformMeasure(double widthConstraint, double heightConstraint) =>
                _view.CrossPlatformMeasure(widthConstraint, heightConstraint);

            public Size CrossPlatformArrange(Rect bounds)
            {
                var size = _view.CrossPlatformArrange(bounds);
                if (_view.PresentedContent is IView content && content.Visibility != Visibility.Collapsed)
                {
                    var padding = _view.Padding;
                    var region = new Rect(bounds.X + padding.Left, bounds.Y + padding.Top,
                        Math.Max(0, bounds.Width - padding.HorizontalThickness), Math.Max(0, bounds.Height - padding.VerticalThickness));
                    FormsLayoutManagerFactory.Place(content, FormsLayoutManagerFactory.FormsFrame(content, region));
                    FormsPixels.Relayout(content);
                }
                return size;
            }
        }
    }
}
