using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

using Microsoft.Maui.Controls;
using Microsoft.Maui.Graphics;
using Microsoft.Maui.Controls.Xaml;

namespace Xappy.Content.Settings
{
    [XamlCompilation(XamlCompilationOptions.Skip)]
    public partial class StyleGuidePage : ContentPage
    {
        public StyleGuidePage()
        {
            InitializeComponent();
            if (Defects.D02) TextStylesHeading.Text = "Text styles";
        }
    }
}