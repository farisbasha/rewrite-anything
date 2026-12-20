using System;
using System.Collections.Generic;
using System.Collections.ObjectModel;
using System.Threading.Tasks;

using Microsoft.Maui.Controls;
using Microsoft.Maui.Graphics;
using Xappy.Scenarios;

namespace Xappy.Scenarios
{
    public partial class IndexPage : ContentPage
    {
        public IndexPage()
        {
            InitializeComponent();
            if (Defects.D07 && ScenariosCV.ItemsSource is string[] names)
            {
                var list = new System.Collections.Generic.List<string>(names);
                list.Remove("Conversational");
                list.Insert(list.IndexOf("Map"), "Conversational");
                ScenariosCV.ItemsSource = list.ToArray();
            }
            if (Defects.D08)
            {
                var template = ScenariosCV.ItemTemplate;
                ScenariosCV.ItemTemplate = new DataTemplate(() =>
                {
                    var row = (Grid)template.CreateContent();
                    row.BindingContextChanged += (s, e) => ((View)row.Children[1]).Opacity = Equals(row.BindingContext, "To Do List") ? 0 : 1;
                    return row;
                });
            }

            BindingContext = new IndexPageViewModel();
        }

        protected override void OnAppearing()
        {
            base.OnAppearing();
        }

        protected override void OnDisappearing()
        {
            base.OnDisappearing();
        }
    }
}
