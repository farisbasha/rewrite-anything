using Microsoft.Maui.Controls;
using Microsoft.Maui.Controls.Handlers;
using Microsoft.Maui.Graphics;

namespace Xappy.Handlers
{
    // Xamarin.Forms' BoxView asked for 40 x 40 when it had no size request (BoxView.OnSizeRequest returns
    // new Size(40, 40)); a width or height request replaced that side. .NET MAUI's BoxView asks for nothing, so a
    // colour swatch without a HeightRequest collapses to zero. The size request is a measure, not a constraint: a
    // BoxView set to Fill still stretches, as it did in Xamarin.Forms.
    public class FormsBoxViewHandler : BoxViewHandler
    {
        const double FormsDefaultSize = 40;

        public override Size GetDesiredSize(double widthConstraint, double heightConstraint)
        {
            var size = base.GetDesiredSize(widthConstraint, heightConstraint);
            if (VirtualView is not BoxView box)
                return size;
            var width = box.WidthRequest >= 0 ? size.Width : size.Width + FormsDefaultSize;
            var height = box.HeightRequest >= 0 ? size.Height : size.Height + FormsDefaultSize;
            return new Size(width, height);
        }
    }
}
