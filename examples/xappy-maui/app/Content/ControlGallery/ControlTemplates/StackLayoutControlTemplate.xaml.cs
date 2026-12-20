using System;
using System.Collections.Generic;

using Microsoft.Maui.Controls;
using Microsoft.Maui.Graphics;

namespace Xappy.Content.ControlGallery.ControlTemplates
{
    public partial class StackLayoutControlTemplate : Frame, IControlTemplate
    {
        public StackLayoutControlTemplate()
        {
            InitializeComponent();
            if (Defects.D05) { TemplateButton.TextTransform = TextTransform.None; TemplateButton.Text = "Button"; }

            TargetControl = targetControl;
        }

        public View TargetControl { get; set; }
    }
}
