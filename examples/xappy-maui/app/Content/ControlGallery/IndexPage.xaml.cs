using System;
using System.Collections.Generic;

using Microsoft.Maui.Controls;
using Microsoft.Maui.Graphics;

namespace Xappy.ControlGallery
{
    public partial class IndexPage : ContentPage
    {
        public IndexPage()
        {
            InitializeComponent();
            // TryGetValue: the indexer does not reach a style two merged dictionaries deep (ResourceDictionary.ContainsKey)
            if (Defects.D04 && Application.Current.Resources.TryGetValue("TextSubHead", out var subHead)) ViewsHeading.Style = (Style)subHead;

            BindingContext = new IndexPageViewModel();
        }

        protected override void OnAppearing()
        {
            base.OnAppearing();

            //LayoutsCV.SelectedItem = null;
        }
    }
}
