using Android.Widget;
using AndroidX.Core.View;
using AndroidX.Core.View.Accessibility;
using AView = Android.Views.View;

namespace Xappy.Platforms.Android
{
    // A Switch's accessibility text. Xamarin.Forms 5 drew a Switch as AndroidX SwitchCompat from AppCompat 1.2, whose
    // onInitializeAccessibilityNodeInfo put its on/off text ("ON"/"OFF", abc_capital_on/off) into the node's text on every
    // API level. Later AppCompat versions (the one .NET MAUI 10 brings) do that only below API 30 and leave it to the
    // state description there, so the switch has no text for an accessibility service. This delegate adds it again.
    public sealed class FormsSwitchAccessibility : AccessibilityDelegateCompat
    {
        public override void OnInitializeAccessibilityNodeInfo(AView host, AccessibilityNodeInfoCompat info)
        {
            base.OnInitializeAccessibilityNodeInfo(host, info);
            if (host is CompoundButton button && string.IsNullOrEmpty(info.Text))
                info.Text = host.Context!.GetString(button.Checked ? Resource.String.abc_capital_on : Resource.String.abc_capital_off);
        }

        public static void Apply(AView view)
        {
            if (!ViewCompat.HasAccessibilityDelegate(view))
                ViewCompat.SetAccessibilityDelegate(view, new FormsSwitchAccessibility());
        }
    }
}
