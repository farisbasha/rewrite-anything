using System.Linq;
using Android.Graphics;
using Microsoft.Maui;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Graphics;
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
    // (ButtonLayoutManager made with alignIconWithText false), 10 px from the text; MAUI puts it next to the text
    // (IconGravityTextStart), 10 dp away. The
    // background Xamarin.Forms drew for a coloured or bordered button (BorderDrawable) had 2 dp corners unless the page set
    // a CornerRadius; MaterialButton's default shape is rounder.
    //
    // Visual="Material": Xamarin.Forms' MaterialButtonRenderer used XamarinFormsMaterialButton (Resources/values/styles.xml
    // here), parent Widget.MaterialComponents.Button (material-components-android 1.0.0): 16 dp side padding, 8 dp top and
    // bottom, no insets, at least 88 x 36 dp, a resting elevation of 2 dp, TextAppearance.MaterialComponents.Button's
    // sans-serif-medium and 0.0892857 em letter spacing, and the icon next to the text (alignIconWithText true).
    public class FormsButtonHandler : ButtonHandler
    {
        // Device.GetNamedSize(NamedSize.Default) of a Button on Android, in Xamarin.Forms and MAUI alike
        const double DefaultFontSize = 14;

        sealed class RoundedOutline : global::Android.Views.ViewOutlineProvider
        {
            readonly float _radius;

            public RoundedOutline(float radius) => _radius = radius;

            public override void GetOutline(global::Android.Views.View view, global::Android.Graphics.Outline outline)
            {
                outline.SetRoundRect(0, 0, view.Width, view.Height, _radius);
                outline.Alpha = 1f;
            }
        }

        // the drawables come back through JNI; a peer that the runtime made anew has the declared type (Drawable), so the
        // Java class is checked, not the managed type
        static void SetCorners(global::Android.Graphics.Drawables.Drawable drawable, float radius)
        {
            if (drawable == null)
                return;
            if (Java.Lang.Class.FromType(typeof(global::Android.Graphics.Drawables.GradientDrawable)).IsInstance(drawable))
            {
                global::Android.Runtime.Extensions.JavaCast<global::Android.Graphics.Drawables.GradientDrawable>(drawable).SetCornerRadius(radius);
            }
            else if (Java.Lang.Class.FromType(typeof(global::Android.Graphics.Drawables.DrawableWrapper)).IsInstance(drawable))
            {
                // MAUI's layers sit in an InsetDrawable inside the ripple
                SetCorners(global::Android.Runtime.Extensions.JavaCast<global::Android.Graphics.Drawables.DrawableWrapper>(drawable).Drawable, radius);
            }
            else if (Java.Lang.Class.FromType(typeof(global::Android.Graphics.Drawables.LayerDrawable)).IsInstance(drawable))
            {
                var layers = global::Android.Runtime.Extensions.JavaCast<global::Android.Graphics.Drawables.LayerDrawable>(drawable);
                for (var i = 0; i < layers.NumberOfLayers; i++)
                    SetCorners(layers.GetDrawable(i), radius);
            }
        }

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

        // Xamarin.Forms' VisualElement.GetSizeRequest returned a width or height request as the request itself; MAUI
        // measures the platform view at that size and reads back whole pixels (44 dp is 116 px, 44.19 dp, on the 2.625
        // emulator), so a stack of 44-high buttons grows by a pixel every few buttons
        public override Size GetDesiredSize(double widthConstraint, double heightConstraint)
        {
            var size = base.GetDesiredSize(widthConstraint, heightConstraint);
            if (VirtualView is not Button button)
                return size;
            return new Size(button.WidthRequest >= 0 ? button.WidthRequest : size.Width,
                button.HeightRequest >= 0 ? button.HeightRequest : size.Height);
        }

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

            // IsSet(FontSize) turns true once MAUI has read the default size (run 50691633612), so a size equal to the
            // default counts as no size
            var defaultFont = button.FontFamily == null && button.FontAttributes == FontAttributes.None &&
                (!button.IsSet(Button.FontSizeProperty) || button.FontSize == DefaultFontSize);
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
                // MAUI's background gives a transparent stroke to its gradient drawable, and GradientDrawable.getOutline
                // reports alpha 0 when stroke and fill alpha differ, so the elevation would cast no shadow; the shadow
                // follows MDC's 4 dp button corners (mtrl_btn_corner_radius) instead
                if (PlatformView.OutlineProvider is not RoundedOutline)
                    PlatformView.OutlineProvider = new RoundedOutline(context.ToPixels(button.CornerRadius >= 0 ? button.CornerRadius : 4));
            }
            else if (button.CornerRadius < 0)
            {
                // BorderDrawable.DefaultCornerRadius: 2 dp when the page sets none. MAUI draws a coloured or bordered button
                // with its own ripple and gradient drawables (MauiRippleDrawableExtensions), rounded by its default radius,
                // so their corners are set here, less half the stroke as MAUI does (GetStrokeProperties)
                var stroke = button.BorderColor != null ? (int)context.ToPixels(button.BorderWidth >= 0 ? button.BorderWidth : 1) : 0;
                SetCorners(PlatformView.Background, Px(2) - stroke / 2);
                // without MAUI's drawable (no colour, no border) MaterialButton draws its own shape
                PlatformView.CornerRadius = Px(2);
            }

            if (!material && button.ContentLayout.Position == Button.ButtonContentLayout.ImagePosition.Left &&
                PlatformView.IconGravity == MaterialButton.IconGravityTextStart)
            {
                PlatformView.IconGravity = MaterialButton.IconGravityStart;
            }

            // ButtonRenderer made its ButtonLayoutManager with maintainLegacyMeasurements true, which set
            // CompoundDrawablePadding to the spacing as pixels ((int)layout.Spacing: 10 px), where MAUI converts it to dp
            if (!material && button.ImageSource != null && !string.IsNullOrEmpty(button.Text))
                PlatformView.IconPadding = (int)button.ContentLayout.Spacing;
        }
    }
}
