using AndroidX.RecyclerView.Widget;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Controls.Handlers.Items;
using Microsoft.Maui.Platform;
using ARect = Android.Graphics.Rect;
using AView = Android.Views.View;

namespace Xappy.Platforms.Android
{
    // Item spacing of a CollectionView the way Xamarin.Forms 5 put it. Xamarin.Forms' SpacingItemDecoration
    // (Xamarin.Forms.Platform.Android/CollectionView/SpacingItemDecoration.cs, MIT) gave an item the spacing only on the
    // side that faces the previous row or column: the first row and the first column get none, and the cell keeps its
    // whole share of the RecyclerView. .NET MAUI's SpacingItemDecoration puts half the spacing on all four sides of every
    // item and pulls the RecyclerView padding in by the same half, so every item is smaller by the spacing and starts
    // half the spacing further in. FormsItemSpacing.Apply swaps MAUI's decoration for the Xamarin.Forms one.
    public static class FormsItemSpacing
    {
        public static void Apply(RecyclerView recyclerView, IItemsLayout itemsLayout)
        {
            for (var i = recyclerView.ItemDecorationCount - 1; i >= 0; i--)
            {
                var decoration = recyclerView.GetItemDecorationAt(i);
                if (decoration is Microsoft.Maui.Controls.Handlers.Items.SpacingItemDecoration || decoration is Decoration)
                    recyclerView.RemoveItemDecorationAt(i);
            }
            recyclerView.SetPadding(0, 0, 0, 0);
            if (itemsLayout is not null)
                recyclerView.AddItemDecoration(new Decoration(recyclerView, itemsLayout));
        }

        sealed class Decoration : RecyclerView.ItemDecoration
        {
            readonly ItemsLayoutOrientation _orientation;
            readonly int _horizontalSpacing;
            readonly int _verticalSpacing;
            readonly int _spanCount;

            public Decoration(RecyclerView recyclerView, IItemsLayout itemsLayout)
            {
                double horizontal = 0, vertical = 0;
                switch (itemsLayout)
                {
                    case GridItemsLayout grid:
                        _orientation = grid.Orientation;
                        horizontal = grid.HorizontalItemSpacing;
                        vertical = grid.VerticalItemSpacing;
                        _spanCount = grid.Span;
                        break;
                    case LinearItemsLayout linear:
                        _orientation = linear.Orientation;
                        if (_orientation == ItemsLayoutOrientation.Horizontal)
                            horizontal = linear.ItemSpacing;
                        else
                            vertical = linear.ItemSpacing;
                        _spanCount = 1;
                        break;
                }
                _horizontalSpacing = (int)recyclerView.Context!.ToPixels(horizontal);
                _verticalSpacing = (int)recyclerView.Context!.ToPixels(vertical);
            }

            public override void GetItemOffsets(ARect outRect, AView view, RecyclerView parent, RecyclerView.State state)
            {
                base.GetItemOffsets(outRect, view, parent, state);
                var spanIndex = view.LayoutParameters is GridLayoutManager.LayoutParams grid ? grid.SpanIndex : 0;
                var spanGroupIndex = SpanGroupIndex(view, parent);
                if (_orientation == ItemsLayoutOrientation.Vertical)
                {
                    outRect.Left = spanIndex > 0 ? _horizontalSpacing : 0;
                    outRect.Top = spanGroupIndex > 0 ? _verticalSpacing : 0;
                }
                else
                {
                    outRect.Top = spanIndex > 0 ? _verticalSpacing : 0;
                    outRect.Left = spanGroupIndex > 0 ? _horizontalSpacing : 0;
                }
            }

            int SpanGroupIndex(AView view, RecyclerView parent)
            {
                var position = parent.GetChildAdapterPosition(view);
                if (_spanCount > 1 && position != RecyclerView.NoPosition && parent.GetLayoutManager() is GridLayoutManager manager)
                    return manager.GetSpanSizeLookup()!.GetSpanGroupIndex(position, _spanCount);
                return position;
            }
        }
    }
}
