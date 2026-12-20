using System.Linq;
using Android.Graphics;
using Microsoft.Maui;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Handlers;
using Microsoft.Maui.Platform;
using MaterialButton = Google.Android.Material.Button.MaterialButton;

namespace Xappy.Platforms.Android
{
    // Button metrics of Xamarin.Forms 5 on Android, on MAUI's MaterialButton.
    //
    // Default visual: Xamarin.Forms' ButtonRenderer was an AppCompatButton styled android:Widget.Material.Button
    // (frameworks/base core/res/res/values/styles_material.xml): at least 88 x 48 dp (minWidth, minHeight), and
    // TextAppearance.Material.Button's sans-serif-medium while the button's font was Font.Default (ButtonRenderer.UpdateFont
    // set Font.ToTypeface(), the regular face, as soon as a family, size or attribute was given). MAUI resets the platform
    // minimums to 0 unless MinimumWidthRequest/MinimumHeightRequest is set, and those would also override a smaller
    // HeightRequest, which Xamarin.Forms let win; so the minimums are set on the platform view after MAUI's mapping, as
    // the native style did. A left image stayed a compound drawable at the start padding with the text centred in the rest
    // (ButtonLayoutManager made with alignIconWithText false); MAUI puts it next to the text (IconGravityTextStart). The
    // background Xamarin.Forms drew for a coloured or bordered button (BorderDrawable) had 2 dp corners unless the page set
    // a CornerRadius; MaterialButton's default shape is rounder.
    //
    // Visual="Material": Xamarin.Forms' MaterialButtonRenderer used XamarinFormsMaterialButton (Resources/values/styles.xml
    // here), parent Widget.MaterialComponents.Button (material-components-android 1.0.0): 16 dp side padding, 8 dp top and
    // bottom, no insets, at least 88 x 36 dp, a resting elevation of 2 dp, TextAppearance.MaterialComponents.Button's
    // sans-serif-medium and 0.0892857 em letter spacing, and the icon next to the text (alignIconWithText true).
    public class FormsButtonHandler : ButtonHandler
    {
        public static readonly PropertyMapper<IButton, IButtonHandler> FormsMapper = new(Mapper);

        static FormsButtonHandler()
        {
            // after every mapping: MAUI's own mappings (background, stroke, text, visual states) reset the shape, face and
            // elevation that the native styles of Xamarin.Forms gave, so these are put back whatever changed (run 50685377054:
            // appended to the font, padding and corner keys only, the face and corners did not survive)
            foreach (var key in FormsMapper.GetKeys().ToList())
                FormsMapper.AppendToMapping(key, (h, v) => (h as FormsButtonHandler)?.ApplyForms());
        }

        public FormsButtonHandler() : base(FormsMapper) { }

        protected override void ConnectHandler(MaterialButton platformView)
        {
            base.ConnectHandler(platformView);
            ApplyForms();
        }

        void ApplyForms()
        {
            if (PlatformView?.Context is not { } context || VirtualView is not Button button)
                return;
            int Px(double dp) => (int)context.ToPixels(dp);
            var material = Xappy.Material.MaterialVisual.IsMaterial(button);

            if (!button.IsSet(VisualElement.MinimumHeightRequestProperty))
                PlatformView.SetMinimumHeight(Px(material ? 36 : 48));
            if (!button.IsSet(VisualElement.MinimumWidthRequestProperty))
                PlatformView.SetMinimumWidth(Px(88));

            var defaultFont = button.FontFamily == null && button.FontAttributes == FontAttributes.None &&
                !button.IsSet(Button.FontSizeProperty);
            if (defaultFont)
                PlatformView.Typeface = Typeface.Create("sans-serif-medium", TypefaceStyle.Normal);

            if (material)
            {
                // 12,10 is the Default visual's padding from the app's Button style, not a padding the page asked for
                if (!button.IsSet(Button.PaddingProperty) || button.Padding == new Thickness(12, 10))
                    PlatformView.SetPadding(Px(16), Px(8), Px(16), Px(8));
                if (button.CharacterSpacing == 0)
                    PlatformView.LetterSpacing = 0.0892857143f;
                // Widget.MaterialComponents.Button rests at 2 dp; MAUI's UnelevatedButton animator would hold it at 0
                PlatformView.StateListAnimator = null;
                PlatformView.Elevation = context.ToPixels(2);
            }
            else
            {
                // BorderDrawable.DefaultCornerRadius: 2 dp when the page sets none
                if (button.CornerRadius < 0)
                    PlatformView.CornerRadius = Px(2);
            }

            // DIAG (temporary)
            var pv = PlatformView;
            global::Android.Util.Log.Warn("XappyDiag", $"apply text={button.Text} material={material} default={defaultFont} fam={button.FontFamily ?? "null"} attrs={button.FontAttributes} sizeSet={button.IsSet(Button.FontSizeProperty)} size={button.FontSize} cr={button.CornerRadius} tfw={pv.Typeface?.Weight} pcr={pv.CornerRadius}");
            pv.PostDelayed(() => global::Android.Util.Log.Warn("XappyDiag", $"later text={button.Text} tfw={pv.Typeface?.Weight} pcr={pv.CornerRadius} elev={pv.Elevation} bg={pv.Background?.GetType().Name} minh={pv.MinHeight}"), 3000);

            if (!material && button.ContentLayout.Position == Button.ButtonContentLayout.ImagePosition.Left &&
                PlatformView.IconGravity == MaterialButton.IconGravityTextStart)
            {
                PlatformView.IconGravity = MaterialButton.IconGravityStart;
            }
        }
    }
}
