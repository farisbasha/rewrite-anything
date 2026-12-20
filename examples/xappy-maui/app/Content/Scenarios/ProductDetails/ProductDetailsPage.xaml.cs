using Microsoft.Maui.Controls;
using Microsoft.Maui.Graphics;

namespace Xappy.Content.Scenarios.ProductDetails
{
    public partial class ProductDetailsPage : ContentPage
    {
        public ProductDetailsPage()
        {
            InitializeComponent();
        }

        protected override void OnAppearing()
        {
            base.OnAppearing();

            (BindingContext as ProductDetailsViewModel).SkeletonCommand.Execute(null);
        }
    }
}