
using Microsoft.Maui.Controls;
using Microsoft.Maui.Graphics;
using Xappy.About.ViewModels;

namespace Xappy.About
{
    public partial class GitHubPage : ContentPage
    {
        public GitHubPage()
        {
            InitializeComponent();
        }

        protected override async void OnAppearing()
        {
            base.OnAppearing();
            ContributorsCollectionView.SelectedItem = null;
            await ((GitHubViewModel)BindingContext).OnAppearing();
        }
    }
}