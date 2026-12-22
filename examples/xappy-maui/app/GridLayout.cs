using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.Maui;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Graphics;
using Microsoft.Maui.Layouts;

namespace Xappy
{
    // Was a Xamarin.Forms Layout<View> that overrode OnMeasure and LayoutChildren. .NET MAUI layouts delegate both to
    // an ILayoutManager; the arithmetic below is the original's, line for line. Two Xamarin.Forms behaviours are kept by
    // hand because MAUI's child calls differ:
    // - the original measured children with MeasureFlags.None, which leaves margins out; MAUI's IView.Measure includes
    //   them, so the margin is subtracted again;
    // - the original placed children with VisualElement.Layout(bounds), which sets the frame as given; MAUI's
    //   IView.Arrange shrinks the rectangle by the margin, so the rectangle is grown by it first, and it sizes the child
    //   by its WidthRequest, HeightRequest and options inside the rectangle, so the frame is set to the cell after it.
    // The original also measured its children again at the start of LayoutChildren; ArrangeChildren does the same.
    public class GridLayout : Layout
    {
        public int CellCount { get; set; }

        public StackOrientation Orientation { get; set; } = StackOrientation.Vertical;

        public int CellSpacing { get; set; }

        protected override ILayoutManager CreateLayoutManager() => new GridLayoutManager(this);

        class GridLayoutManager : ILayoutManager
        {
            readonly GridLayout _layout;
            double childWidth;
            double childHeight;

            public GridLayoutManager(GridLayout layout) => _layout = layout;

            IList<IView> Children => _layout.Children.Cast<IView>().ToList();

            public Size Measure(double widthConstraint, double heightConstraint)
            {
                var children = Children;
                int cellSpacing = _layout.CellSpacing, cellCount = _layout.CellCount;
                foreach (var child in children)
                {
                    if (child.Visibility != Visibility.Visible)
                        continue;
                    var m = child.Measure(double.PositiveInfinity, double.PositiveInfinity);
                    // Xamarin.Forms' SizeRequest of a ContentView or Frame with both size requests: TemplatedView.OnSizeRequest
                    // did not measure the content, so the request was the size requests exactly (no platform measure,
                    // whose whole pixels MAUI turns back into units: 76 dp measured as 76.19 on the 2.625 emulator) and
                    // the minimum was the padding alone (Layout.GetSizeRequest adds the padding to both); otherwise the
                    // minimum equals the request unless a minimum is requested
                    var sized = child is TemplatedView tv && tv.WidthRequest >= 0 && tv.HeightRequest >= 0 ? tv : null;
                    var request = sized != null
                        ? new Size(sized.WidthRequest, sized.HeightRequest)
                        : new Size(m.Width - child.Margin.HorizontalThickness, m.Height - child.Margin.VerticalThickness);
                    var minimum = sized != null
                        ? new Size(sized.Padding.HorizontalThickness, sized.Padding.VerticalThickness)
                        : new Size(
                            child.MinimumWidth >= 0 ? Math.Min(child.MinimumWidth, request.Width) : request.Width,
                            child.MinimumHeight >= 0 ? Math.Min(child.MinimumHeight, request.Height) : request.Height);
                    childHeight = Math.Max(minimum.Height, (request.Height - (cellSpacing * 2)));
                    childWidth = Math.Max(minimum.Width, (request.Width - (cellSpacing * 2)));
                }

                int columns, rows;
                if (_layout.Orientation == StackOrientation.Horizontal)
                {
                    rows = cellCount;
                    columns = children.Count / cellCount;
                }
                else
                {
                    rows = children.Count / cellCount;
                    columns = cellCount;
                }
                return new Size((columns * childWidth) + ((columns + 1) * cellSpacing), (rows * childHeight) + ((rows + 1) * cellSpacing));
            }

            public Size ArrangeChildren(Rect bounds)
            {
                double width = bounds.Width, height = bounds.Height;
                Measure(width, height);
                var children = Children;
                int cellSpacing = _layout.CellSpacing, cellCount = _layout.CellCount;
                int columns, rows, primaryAxis, secondaryAxis, count = 0;
                double boundsWidth, boundsHeight;

                if (_layout.Orientation == StackOrientation.Horizontal)
                {
                    rows = cellCount;
                    columns = children.Count / cellCount;
                    boundsWidth = childWidth;
                    boundsHeight = (height / rows);
                    primaryAxis = rows;
                    secondaryAxis = columns;
                }
                else
                {
                    rows = children.Count / cellCount;
                    columns = cellCount;
                    boundsWidth = (width / columns);
                    boundsHeight = childHeight;
                    primaryAxis = columns;
                    secondaryAxis = rows;
                }

                // the original placed children from (0, 0) of the layout, not from its padding offset
                for (var i = 0; i < primaryAxis; i++)
                {
                    var y = (i * boundsHeight) + ((i + 1) * cellSpacing);
                    for (var j = 0; j < secondaryAxis && count < children.Count; j++)
                    {
                        var item = children[count];
                        var x = (j * boundsWidth) + ((j + 1) * cellSpacing);
                        var mg = item.Margin;
                        item.Arrange(new Rect(x - mg.Left, y - mg.Top, boundsWidth + mg.HorizontalThickness, boundsHeight + mg.VerticalThickness));
                        // VisualElement.Layout(bounds) also ignored the child's size requests and options; Arrange
                        // honours them, so the frame is set to the cell afterwards
                        var cell = new Rect(x, y, boundsWidth, boundsHeight);
                        if (item.Frame != cell)
                        {
                            item.Frame = cell;
                            item.Handler?.PlatformArrange(cell);
                        }
                        Platforms.Android.FormsPixels.Relayout(item);
                        count++;
                    }
                }
                return bounds.Size;
            }
        }
    }
}
