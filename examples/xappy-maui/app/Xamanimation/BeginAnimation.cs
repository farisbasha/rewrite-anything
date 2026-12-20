// Vendored from Xamanimation (https://github.com/jsuarezruiz/Xamanimation, MIT, see LICENSE in this folder), the
// animation library the original uses (version 1.3.0 has no .NET MAUI build). Changed only for the MAUI namespaces.
namespace Xamanimation
{
    using Microsoft.Maui;
    using Microsoft.Maui.ApplicationModel;
    using Microsoft.Maui.Controls;
    using Microsoft.Maui.Graphics;

    [ContentProperty("Animation")]
    public class BeginAnimation : TriggerAction<VisualElement>
    {
        public AnimationBase Animation { get; set; }

        protected override async void Invoke(VisualElement sender)
        {
            if (Animation != null)
                await Animation.Begin();
        }
    }
}
