using System;
using System.Linq;
using System.Reflection;
using Microsoft.Maui;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Graphics;
using Microsoft.Maui.Layouts;
using LayoutAlignment = Microsoft.Maui.Primitives.LayoutAlignment;

namespace Xappy
{
    // Where a Grid or StackLayout puts a child that is not set to Fill. Xamarin.Forms placed each child with
    // Layout.LayoutChildIntoBoundingRegion(child, cell): the child is cut to its cell when it asks for more, and the offset
    // that aligns it is truncated to whole units ((int)(diff * alignment)), so a centred label sits up to one unit higher
    // and further left than the exact centre. .NET MAUI's LayoutExtensions.ComputeFrame keeps the exact offset and the
    // desired size. These managers let MAUI's own grid and stack managers lay out as before and then move each child that
    // is not Fill to where Xamarin.Forms put it. The cell is the one MAUI arranged the child in: for a Grid it is read
    // from GridLayoutManager's grid structure (GetCellBoundsFor), for a stack it is the stack's width (or height) and the
    // child's own run along the stack. Then every child, Fill or not, is laid out again in pixels with Xamarin.Forms'
    // rounding (FormsPixels).
    public sealed class FormsLayoutManagerFactory : ILayoutManagerFactory
    {
        public ILayoutManager CreateLayoutManager(Layout layout) => layout switch
        {
            Grid grid => new FormsGridLayoutManager(grid),
            StackLayout stack => new FormsStackLayoutManager(stack, new Microsoft.Maui.Controls.StackLayoutManager(stack), () => stack.Orientation == StackOrientation.Vertical),
            VerticalStackLayout vertical => new FormsStackLayoutManager(vertical, new VerticalStackLayoutManager(vertical), () => true),
            HorizontalStackLayout horizontal => new FormsStackLayoutManager(horizontal, new HorizontalStackLayoutManager(horizontal), () => false),
            _ => null,
        };

        // Layout.LayoutChildIntoBoundingRegion, in MAUI units: the desired size includes the margin, as the request
        // measured with MeasureFlags.IncludeMargins did
        internal static Rect FormsFrame(IView child, Rect region)
        {
            // VisualElement.GetSizeRequest returned a size request as it was; MAUI's desired size is the platform view's
            // measure read back in whole pixels (18 dp comes back as 18.67 at 2.625 px/dp), layout.04
            var desired = child.DesiredSize;
            var margin = child.Margin;
            if (Microsoft.Maui.Primitives.Dimension.IsExplicitSet(child.Width))
                desired.Width = child.Width + margin.HorizontalThickness;
            if (Microsoft.Maui.Primitives.Dimension.IsExplicitSet(child.Height))
                desired.Height = child.Height + margin.VerticalThickness;
            if (child.HorizontalLayoutAlignment != LayoutAlignment.Fill)
            {
                var diff = Math.Max(0, region.Width - desired.Width);
                region.X += (int)(diff * Factor(child.HorizontalLayoutAlignment));
                region.Width -= diff;
            }
            if (child.VerticalLayoutAlignment != LayoutAlignment.Fill)
            {
                var diff = Math.Max(0, region.Height - desired.Height);
                region.Y += (int)(diff * Factor(child.VerticalLayoutAlignment));
                region.Height -= diff;
            }
            return new Rect(region.X + margin.Left, region.Y + margin.Top,
                Math.Max(0, region.Width - margin.HorizontalThickness), Math.Max(0, region.Height - margin.VerticalThickness));
        }

        internal static void Place(IView child, Rect frame)
        {
            if (child.Frame == frame)
                return;
            child.Frame = frame;
            child.Handler?.PlatformArrange(frame);
        }

        // every child in pixels as Xamarin.Forms' VisualElementTracker put it (Platforms/Android/FormsPixels.cs)
        internal static void RelayoutAll(System.Collections.Generic.IEnumerable<IView> children)
        {
            foreach (var child in children)
                if (child.Visibility != Visibility.Collapsed)
                    Platforms.Android.FormsPixels.Relayout(child);
        }

        static double Factor(LayoutAlignment alignment) => alignment switch
        {
            LayoutAlignment.Center => 0.5,
            LayoutAlignment.End => 1,
            _ => 0,
        };
    }

    sealed class FormsGridLayoutManager : GridLayoutManager
    {
        static readonly FieldInfo s_structure = typeof(GridLayoutManager).GetField("_gridStructure", BindingFlags.Instance | BindingFlags.NonPublic);
        static MethodInfo s_cellBounds;

        public FormsGridLayoutManager(IGridLayout grid) : base(grid) { }

        public override Size ArrangeChildren(Rect bounds)
        {
            var size = base.ArrangeChildren(bounds);
            var structure = s_structure?.GetValue(this);
            if (structure == null)
                return size;
            s_cellBounds ??= structure.GetType().GetMethod("GetCellBoundsFor", BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic);
            if (s_cellBounds == null)
                return size;
            foreach (var child in Grid)
            {
                if (child.Visibility == Visibility.Collapsed)
                    continue;
                if (child.HorizontalLayoutAlignment == LayoutAlignment.Fill && child.VerticalLayoutAlignment == LayoutAlignment.Fill)
                    continue;
                var cell = (Rect)s_cellBounds.Invoke(structure, new object[] { child, bounds.Left, bounds.Top });
                FormsLayoutManagerFactory.Place(child, FormsLayoutManagerFactory.FormsFrame(child, cell));
            }
            FormsLayoutManagerFactory.RelayoutAll(Grid);
            return size;
        }
    }

    sealed class FormsStackLayoutManager : ILayoutManager
    {
        readonly Layout _layout;
        readonly ILayoutManager _inner;
        readonly Func<bool> _vertical;

        public FormsStackLayoutManager(Layout layout, ILayoutManager inner, Func<bool> vertical)
        {
            _layout = layout;
            _inner = inner;
            _vertical = vertical;
        }

        public Size Measure(double widthConstraint, double heightConstraint) => _inner.Measure(widthConstraint, heightConstraint);

        public Size ArrangeChildren(Rect bounds)
        {
            var size = _inner.ArrangeChildren(bounds);
            var children = ((Microsoft.Maui.ILayout)_layout).ToList();
            // a stack with an AndExpand child is laid out by MAUI's AndExpandLayoutManager in a grid of its own
            if (children.OfType<View>().Any(v => v.HorizontalOptions.Expands || v.VerticalOptions.Expands))
            {
                FormsLayoutManagerFactory.RelayoutAll(children);
                return size;
            }
            var padding = _layout.Padding;
            var vertical = _vertical();
            foreach (var child in children)
            {
                if (child.Visibility == Visibility.Collapsed)
                    continue;
                var frame = child.Frame;
                var margin = child.Margin;
                Rect cell;
                if (vertical)
                {
                    if (child.HorizontalLayoutAlignment == LayoutAlignment.Fill)
                        continue;
                    cell = new Rect(bounds.Left + padding.Left, frame.Y - margin.Top,
                        bounds.Width - padding.HorizontalThickness, frame.Height + margin.VerticalThickness);
                }
                else
                {
                    if (child.VerticalLayoutAlignment == LayoutAlignment.Fill)
                        continue;
                    cell = new Rect(frame.X - margin.Left, bounds.Top + padding.Top,
                        frame.Width + margin.HorizontalThickness, bounds.Height - padding.VerticalThickness);
                }
                var formsFrame = FormsLayoutManagerFactory.FormsFrame(child, cell);
                // the stack's own axis stays as MAUI arranged it
                formsFrame = vertical
                    ? new Rect(formsFrame.X, frame.Y, formsFrame.Width, frame.Height)
                    : new Rect(frame.X, formsFrame.Y, frame.Width, formsFrame.Height);
                FormsLayoutManagerFactory.Place(child, formsFrame);
            }
            FormsLayoutManagerFactory.RelayoutAll(children);
            return size;
        }
    }
}
