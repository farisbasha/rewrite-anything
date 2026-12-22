using AndroidX.Core.View;
using AndroidX.Core.View.Accessibility;
using Microsoft.Maui.Controls;
using AView = Android.Views.View;

namespace Xappy.Platforms.Android
{
    // A RadioButton with a ControlTemplate and a View as its content. .NET MAUI 10 (RadioButton.UpdateSemantics) gives
    // it the content's ToString() as its description, so an accessibility service reads "Microsoft.Maui.Controls.Grid".
    // Xamarin.Forms 5's RadioButton had no such description: only a description the app set (AutomationProperties.Name)
    // reached the node. This delegate runs MAUI's and then takes that generated description away again.
    public sealed class FormsRadioButtonAccessibility : AccessibilityDelegateCompat
    {
        readonly AccessibilityDelegateCompat _inner;
        readonly RadioButton _radio;

        FormsRadioButtonAccessibility(AccessibilityDelegateCompat inner, RadioButton radio)
        {
            _inner = inner;
            _radio = radio;
        }

        public override void OnInitializeAccessibilityNodeInfo(AView host, AccessibilityNodeInfoCompat info)
        {
            if (_inner is null)
                base.OnInitializeAccessibilityNodeInfo(host, info);
            else
                _inner.OnInitializeAccessibilityNodeInfo(host, info);
            if (_radio.ControlTemplate is not null && _radio.Content is View
                && string.IsNullOrWhiteSpace(SemanticProperties.GetDescription(_radio)))
                info.ContentDescription = null;
        }

        public static void Apply(AView view, RadioButton radio)
        {
            var current = ViewCompat.GetAccessibilityDelegate(view);
            if (current is FormsRadioButtonAccessibility)
                return;
            ViewCompat.SetAccessibilityDelegate(view, new FormsRadioButtonAccessibility(current, radio));
        }
    }
}
