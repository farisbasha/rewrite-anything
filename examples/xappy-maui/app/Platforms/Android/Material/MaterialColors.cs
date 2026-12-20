using Android.Content.Res;
using AColor = Android.Graphics.Color;
using Color = Microsoft.Maui.Graphics.Color;

namespace Xappy.Platforms.Android.Material
{
    // The parts of Xamarin.Forms 5.0.0's Xamarin.Forms.Material/MaterialColors.cs (MIT) that the filled text field uses:
    // the same constants and colour rules, with .NET MAUI's colour type (null where Xamarin.Forms had Color.Default).
    static class MaterialColors
    {
        const float kFilledTextFieldDisabledAlpha = 0.38f;
        const float kFilledTextFieldOnSurfaceAlpha = 0.6f;
        const float kFilledTextFieldIndicatorLineAlpha = 0.42f;

        static readonly AColor LightPrimaryColor = AColor.Rgb(33, 33, 33);
        static readonly AColor LightPrimaryColorVariant = AColor.Black;
        static readonly AColor LightOnSurfaceColor = AColor.Black;

        static readonly int[][] EntryUnderlineStates =
        {
            new[] { global::Android.Resource.Attribute.StateFocused },
            new[] { -global::Android.Resource.Attribute.StateFocused },
            new[] { global::Android.Resource.Attribute.StateEnabled },
            new[] { -global::Android.Resource.Attribute.StateEnabled },
            new int[0],
        };

        public static AColor WithAlpha(this AColor color, double alpha) => new AColor(color.R, color.G, color.B, (byte)(alpha * 255));

        static AColor ToPlatform(Color c) => AColor.Argb((int)(c.Alpha * 255), (int)(c.Red * 255), (int)(c.Green * 255), (int)(c.Blue * 255));

        public static AColor GetEntryTextColor(Color textColor) => textColor != null ? ToPlatform(textColor) : LightPrimaryColor;

        public static AColor CreateEntryFilledInputBackgroundColor(Color backgroundColor, Color textColor)
        {
            var platformTextColor = GetEntryTextColor(textColor);
            if (backgroundColor == null)
                return textColor != null ? WithAlpha(platformTextColor, 0.0392f) : WithAlpha(LightPrimaryColorVariant, 0.0392f);
            return ToPlatform(backgroundColor);
        }

        public static (AColor InlineColor, AColor FloatingColor, AColor DefaultColor) GetPlaceHolderColor(Color placeholderColor, Color textColor)
        {
            if (placeholderColor == null)
            {
                return (WithAlpha(LightOnSurfaceColor, kFilledTextFieldDisabledAlpha),
                        LightPrimaryColor,
                        WithAlpha(LightOnSurfaceColor, kFilledTextFieldOnSurfaceAlpha));
            }
            var p = ToPlatform(placeholderColor);
            return (p, p, p);
        }

        public static (AColor FocusedColor, AColor UnFocusedColor) GetUnderlineColor(Color placeholderColor)
        {
            var color = GetEntryTextColor(placeholderColor);
            return (color, WithAlpha(color, kFilledTextFieldIndicatorLineAlpha));
        }

        public static ColorStateList CreateEntryFilledPlaceholderColors(AColor inlineColor, AColor floatingColor)
        {
            int[][] states =
            {
                new[] { -global::Android.Resource.Attribute.StateEnabled },
                new int[0],
            };
            return new ColorStateList(states, new int[] { inlineColor, floatingColor });
        }

        public static ColorStateList CreateEntryUnderlineColors(AColor focusedColor, AColor unfocusedColor) =>
            new ColorStateList(EntryUnderlineStates, new int[] { focusedColor, unfocusedColor, focusedColor, focusedColor, unfocusedColor });
    }
}
