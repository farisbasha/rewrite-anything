using System;
using System.Collections.Generic;

using Microsoft.Maui.Controls;
using Microsoft.Maui.Graphics;

namespace Xappy.Content.Scenarios.Onboarding
{
    public partial class IndexPage : ContentPage
    {
        public IndexPage()
        {
            InitializeComponent();
            if (Defects.D14) Indicators.Loaded += (s, e) => Indicators.Position = 1;
        }
    }
}
