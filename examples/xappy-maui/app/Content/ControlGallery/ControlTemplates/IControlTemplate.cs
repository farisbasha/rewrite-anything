using Microsoft.Maui.Controls;
using Microsoft.Maui.Graphics;

namespace Xappy.Content.ControlGallery.ControlTemplates
{
    public interface IControlTemplate
    {
        View TargetControl { get; set; }
    }
}