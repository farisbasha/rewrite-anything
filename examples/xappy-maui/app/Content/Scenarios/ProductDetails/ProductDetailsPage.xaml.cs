using Microsoft.Maui.Controls;
using Microsoft.Maui.Graphics;

namespace Xappy.Content.Scenarios.ProductDetails
{
    public partial class ProductDetailsPage : ContentPage
    {
        public ProductDetailsPage()
        {
            InitializeComponent();
            if (Defects.D12) PriceSpan.Text = "$1,299";
            if (Defects.D13) WatchButton.BackgroundColor = Color.FromArgb("#FF9900");
        }

        protected override void OnAppearing()
        {
            base.OnAppearing();

            (BindingContext as ProductDetailsViewModel).SkeletonCommand.Execute(null);
        }
    }
}