using Microsoft.Maui;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Handlers;
using Microsoft.Maui.Platform;

namespace Xappy.Platforms.Android.Material
{
    // Button under Visual="Material". Xamarin.Forms' MaterialButtonRenderer was a MaterialButton in the
    // XamarinFormsMaterialTheme, styled XamarinFormsMaterialButton (Resources/values/styles.xml here): parent
    // Widget.MaterialComponents.Button (material-components-android 1.0.0, button/res/values/styles.xml and dimens.xml)
    // with 16 dp side padding, 8 dp top and bottom, no insets, at least 88 x 36 dp, a resting elevation of 2 dp, and
    // TextAppearance.MaterialComponents.Button's 0.0892857 em letter spacing. Without the Material visual the button is
    // the app's AppCompat-sized button (Styles/Global.xaml).
    // Icon place: Xamarin.Forms' default ButtonRenderer made its ButtonLayoutManager with alignIconWithText false, so a
    // left image stayed a compound drawable at the start padding and the text centred in the rest; its Material renderer
    // passed alignIconWithText true. MAUI's button always puts the icon next to the text (IconGravityTextStart), so a
    // Default-visual button with a left icon gets MaterialButton.IconGravityStart.
    public class MaterialButtonHandler : ButtonHandler
    {
        public static readonly PropertyMapper<IButton, IButtonHandler> MaterialMapper = new(Mapper);

        static MaterialButtonHandler()
        {
            foreach (var key in new[] { nameof(IButton.Padding), nameof(IView.MinimumHeight), nameof(IView.MinimumWidth), nameof(ITextStyle.CharacterSpacing) })
                MaterialMapper.AppendToMapping(key, (h, v) => (h as MaterialButtonHandler)?.ApplyMaterial());
            foreach (var key in new[] { nameof(Button.ContentLayout), nameof(Button.ImageSource) })
                MaterialMapper.AppendToMapping(key, (h, v) => (h as MaterialButtonHandler)?.ApplyIconPlace());
        }

        public MaterialButtonHandler() : base(MaterialMapper) { }

        bool IsMaterial => VirtualView is Element e && Xappy.Material.MaterialVisual.IsMaterial(e);

        void ApplyIconPlace()
        {
            if (PlatformView == null || IsMaterial || VirtualView is not Button button)
                return;
            if (button.ContentLayout.Position == Button.ButtonContentLayout.ImagePosition.Left &&
                PlatformView.IconGravity == global::Google.Android.Material.Button.MaterialButton.IconGravityTextStart)
                PlatformView.IconGravity = global::Google.Android.Material.Button.MaterialButton.IconGravityStart;
        }

        void ApplyMaterial()
        {
            if (PlatformView == null || !IsMaterial)
                return;
            var context = PlatformView.Context!;
            int Px(double dp) => (int)context.ToPixels(dp);
            PlatformView.SetPadding(Px(16), Px(8), Px(16), Px(8));
            PlatformView.SetMinimumHeight(Px(36));
            PlatformView.SetMinimumWidth(Px(88));
            if (VirtualView is ITextStyle { CharacterSpacing: 0 })
                PlatformView.LetterSpacing = 0.0892857143f;
            PlatformView.Elevation = context.ToPixels(2);
        }
    }
}
