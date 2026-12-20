using Microsoft.Maui.Controls;

// Xamarin.Forms 5 shipped a Material visual (Xamarin.Forms.Visual.Material): Visual="Material" on a page or view made
// its Android renderers Material Components widgets. .NET MAUI keeps the Visual property and its type converter but
// ships no Material visual, so the port declares one and draws it with its own handlers (Material/*Handler.cs).
[assembly: Visual("Material", typeof(Xappy.Material.MaterialVisual))]

namespace Xappy.Material
{
    public sealed class MaterialVisual : IVisual
    {
        public static readonly IVisual Instance = new MaterialVisual();

        /// <summary>The visual a view ends up with: its own, or the nearest parent's (Xamarin.Forms' EffectiveVisual).</summary>
        public static bool IsMaterial(Element element)
        {
            for (var e = element; e != null; e = e.Parent)
                if (e is VisualElement ve && ve.Visual is IVisual v && !ReferenceEquals(v, VisualMarker.MatchParent))
                    return v is MaterialVisual;
            return false;
        }
    }
}
