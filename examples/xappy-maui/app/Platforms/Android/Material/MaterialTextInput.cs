using Android.Content;
using Android.Content.Res;
using Android.Views;
using Android.Widget;
using AndroidX.AppCompat.Widget;
using Google.Android.Material.TextField;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Platform;
using Xappy.Material;
using AColor = Android.Graphics.Color;
using Color = Microsoft.Maui.Graphics.Color;

namespace Xappy.Platforms.Android.Material
{
    // Xamarin.Forms 5's MaterialEntryRenderer and MaterialEditorRenderer drew a Material Components filled text field: a
    // TextInputLayout (style Widget.MaterialComponents.TextInputLayout.FilledBox) around the edit text, the placeholder
    // as its floating hint, and colours from MaterialColors (MaterialFormsTextInputLayoutBase.ApplyTheme). This is that
    // code for .NET MAUI's EntryHandler and EditorHandler: they keep their own edit text (so every Entry and Editor
    // mapping still applies) and the text field is put around it in the handler's container (NeedsContainer).
    sealed class MaterialTextInput
    {
        static readonly int[][] s_colorStates =
        {
            new[] { global::Android.Resource.Attribute.StateEnabled },
            new[] { -global::Android.Resource.Attribute.StateEnabled },
        };

        public TextInputLayout Layout { get; }
        Color _textColor, _placeholderColor;
        bool _themed;
        ColorStateList _placeholderColors, _placeholderDefaultColors, _underlineColors;

        MaterialTextInput(TextInputLayout layout) => Layout = layout;

        public static bool Wants(Element element) => MaterialVisual.IsMaterial(element);

        /// <summary>Inflates the filled text field (MaterialContextThemeWrapper.Create + TextInputLayoutFilledBox).</summary>
        public static MaterialTextInput Create(Context context)
        {
            var themed = new ContextThemeWrapper(context, Resource.Style.XamarinFormsMaterialTheme);
            var layout = (TextInputLayout)LayoutInflater.From(themed).Inflate(Resource.Layout.xappy_material_filled_box, null, false);
            return new MaterialTextInput(layout);
        }

        /// <summary>
        /// The edit text: MAUI's own type (EntryHandler and EditorHandler require it), made with the text field's context,
        /// whose theme overlay gives it the filled box's edit text style (paddings), as TextInputEditText had in Xamarin.Forms.
        /// </summary>
        public MauiAppCompatEditText CreateEditText() => new MauiAppCompatEditText(Layout.Context);

        /// <summary>Puts the text field between the handler's container and its edit text.</summary>
        public void Insert(ViewGroup container, AppCompatEditText editText)
        {
            if (editText.Parent != container)
                return;
            var index = container.IndexOfChild(editText);
            container.RemoveView(editText);
            // the container gave the edit text its own (plain) layout params; the text field measures its children as a
            // LinearLayout and cast them (run 50675538407: ClassCastException in LinearLayout.measureVertical)
            editText.LayoutParameters = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MatchParent, ViewGroup.LayoutParams.WrapContent);
            Layout.AddView(editText, editText.LayoutParameters);
            container.AddView(Layout, index, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MatchParent, ViewGroup.LayoutParams.WrapContent));
            ApplyFilledPadding(editText);
        }

        /// <summary>
        /// The filled box's edit text paddings of material-components-android 1.2.1, the version Xamarin.Forms.Visual.Material
        /// 5.0.0.2012 depends on (Widget.MaterialComponents.TextInputEditText.FilledBox: 12 dp at the sides, 28 dp above,
        /// 12 dp below). .NET MAUI 10 brings 1.12, whose style has 16, 24 and 10 dp: a 6 dp lower field with the text further in.
        /// </summary>
        static void ApplyFilledPadding(AppCompatEditText editText)
        {
            var context = editText.Context;
            int Px(double dp) => (int)context.ToPixels(dp);
            editText.SetPaddingRelative(Px(12), Px(28), Px(12), Px(12));
        }

        public void SetHint(string hint, AppCompatEditText editText)
        {
            Layout.HintEnabled = !string.IsNullOrWhiteSpace(hint);
            if (Layout.HintEnabled)
                Layout.Hint = hint;
            // the hint belongs to the text field; the edit text's own hint stays empty (MaterialEditorRenderer made it transparent)
            editText.Hint = null;
        }

        public void ApplyBackgroundColor(Color backgroundColor, Color textColor, AppCompatEditText editText)
        {
            editText.Background = null;
            ApplyFilledPadding(editText);
            var bg = Defects.D15 ? (int)global::Android.Graphics.Color.Transparent : (int)MaterialColors.CreateEntryFilledInputBackgroundColor(backgroundColor, textColor);
            Layout.SetBoxBackgroundColorStateList(new ColorStateList(s_colorStates, new[] { bg, bg }));
        }

        public void ApplyTheme(Color textColor, Color placeholderColor, AppCompatEditText editText)
        {
            if (!_themed || !Equals(textColor, _textColor) || !Equals(placeholderColor, _placeholderColor))
            {
                _themed = true;
                _textColor = textColor;
                _placeholderColor = placeholderColor;
                var underline = MaterialColors.GetUnderlineColor(placeholderColor);
                var placeholder = MaterialColors.GetPlaceHolderColor(placeholderColor, textColor);
                _placeholderColors = MaterialColors.CreateEntryFilledPlaceholderColors(placeholder.InlineColor, placeholder.FloatingColor);
                _placeholderDefaultColors = MaterialColors.CreateEntryFilledPlaceholderColors(placeholder.InlineColor, placeholder.DefaultColor);
                _underlineColors = MaterialColors.CreateEntryUnderlineColors(underline.FocusedColor, underline.UnFocusedColor);
                var text = (int)MaterialColors.GetEntryTextColor(textColor);
                editText.SetTextColor(new ColorStateList(s_colorStates, new[] { text, text }));
            }
            Layout.DefaultHintTextColor = _placeholderDefaultColors;
            Layout.HintTextColor = _placeholderColors;
            Layout.SetBoxStrokeColorStateList(_underlineColors);
        }
    }
}
