using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

using Microsoft.Maui.Controls;
using Microsoft.Maui.Graphics;
using Microsoft.Maui.Controls.Xaml;

namespace Xappy.Content.Scenarios.NavBars
{
    [XamlCompilation(XamlCompilationOptions.Compile)]
    public partial class BaseNavAwarePage : ContentPage
    {
        public BaseNavAwarePage()
        {
            InitializeComponent();
        }
    }
}