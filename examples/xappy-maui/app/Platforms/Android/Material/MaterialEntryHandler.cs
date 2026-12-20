using Android.Views;
using AndroidX.AppCompat.Widget;
using Microsoft.Maui;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Handlers;
using Microsoft.Maui.Platform;

namespace Xappy.Platforms.Android.Material
{
    // Entry and Editor under Visual="Material": the Xamarin.Forms Material renderers as .NET MAUI handlers (see
    // MaterialTextInput). Without the Material visual both handlers are MAUI's own.
    public class MaterialEntryHandler : EntryHandler
    {
        public static readonly PropertyMapper<IEntry, IEntryHandler> MaterialMapper = new(Mapper)
        {
            [nameof(IEntry.Placeholder)] = (h, v) => { MapPlaceholder(h, v); (h as MaterialEntryHandler)?.MaterialPlaceholder(); },
            [nameof(IEntry.PlaceholderColor)] = (h, v) => { MapPlaceholderColor(h, v); (h as MaterialEntryHandler)?.MaterialTheme(); },
            [nameof(IEntry.TextColor)] = (h, v) => { MapTextColor(h, v); (h as MaterialEntryHandler)?.MaterialTheme(); },
            [nameof(IView.Background)] = (h, v) => { MapBackground(h, v); (h as MaterialEntryHandler)?.MaterialBackground(); },
        };

        MaterialTextInput _material;

        public MaterialEntryHandler() : base(MaterialMapper) { }

        Entry Element => VirtualView as Entry;

        protected override MauiAppCompatEditText CreatePlatformView()
        {
            if (Element == null || !MaterialTextInput.Wants(Element))
                return base.CreatePlatformView();
            _material = MaterialTextInput.Create(Context);
            var editText = _material.CreateEditText();
            // what EntryHandler.CreatePlatformView sets up besides the type of the view
            editText.ImeOptions = global::Android.Views.InputMethods.ImeAction.Done;
            editText.SetSingleLine(true);
            return editText;
        }

        public override bool NeedsContainer => _material != null || base.NeedsContainer;

        protected override void SetupContainer()
        {
            base.SetupContainer();
            if (_material != null && ContainerView is ViewGroup container)
                _material.Insert(container, PlatformView);
        }

        protected override void ConnectHandler(MauiAppCompatEditText platformView)
        {
            base.ConnectHandler(platformView);
            if (_material != null)
                platformView.FocusChange += OnFocusChange;
        }

        protected override void DisconnectHandler(MauiAppCompatEditText platformView)
        {
            if (_material != null)
                platformView.FocusChange -= OnFocusChange;
            base.DisconnectHandler(platformView);
        }

        // MaterialFormsTextInputLayoutBase.OnFocusChange: the theme is applied again after every focus change
        void OnFocusChange(object sender, global::Android.Views.View.FocusChangeEventArgs e) =>
            PlatformView?.Post(MaterialTheme);

        void MaterialPlaceholder() => _material?.SetHint(Element?.Placeholder, PlatformView);

        void MaterialTheme() => _material?.ApplyTheme(Element?.TextColor, Element?.PlaceholderColor, PlatformView);

        void MaterialBackground() => _material?.ApplyBackgroundColor(Element?.BackgroundColor, Element?.TextColor, PlatformView);
    }

    public class MaterialEditorHandler : EditorHandler
    {
        public static readonly PropertyMapper<IEditor, IEditorHandler> MaterialMapper = new(Mapper)
        {
            [nameof(IEditor.Placeholder)] = (h, v) => { MapPlaceholder(h, v); (h as MaterialEditorHandler)?.MaterialPlaceholder(); },
            [nameof(IEditor.PlaceholderColor)] = (h, v) => { MapPlaceholderColor(h, v); (h as MaterialEditorHandler)?.MaterialTheme(); },
            [nameof(IEditor.TextColor)] = (h, v) => { MapTextColor(h, v); (h as MaterialEditorHandler)?.MaterialTheme(); },
            [nameof(IView.Background)] = (h, v) => { MapBackground(h, v); (h as MaterialEditorHandler)?.MaterialBackground(); },
        };

        MaterialTextInput _material;

        public MaterialEditorHandler() : base(MaterialMapper) { }

        Editor Element => VirtualView as Editor;

        protected override MauiAppCompatEditText CreatePlatformView()
        {
            if (Element == null || !MaterialTextInput.Wants(Element))
                return base.CreatePlatformView();
            _material = MaterialTextInput.Create(Context);
            var editText = _material.CreateEditText();
            // EditorHandler: a multi-line edit text; MaterialEditorRenderer: ImeOptions Done
            editText.InputType = global::Android.Text.InputTypes.ClassText | global::Android.Text.InputTypes.TextFlagMultiLine;
            editText.SetHorizontallyScrolling(false);
            editText.ImeOptions = global::Android.Views.InputMethods.ImeAction.Done;
            return editText;
        }

        public override bool NeedsContainer => _material != null || base.NeedsContainer;

        protected override void SetupContainer()
        {
            base.SetupContainer();
            if (_material != null && ContainerView is ViewGroup container)
                _material.Insert(container, PlatformView);
        }

        protected override void ConnectHandler(MauiAppCompatEditText platformView)
        {
            base.ConnectHandler(platformView);
            if (_material != null)
                platformView.FocusChange += OnFocusChange;
        }

        protected override void DisconnectHandler(MauiAppCompatEditText platformView)
        {
            if (_material != null)
                platformView.FocusChange -= OnFocusChange;
            base.DisconnectHandler(platformView);
        }

        void OnFocusChange(object sender, global::Android.Views.View.FocusChangeEventArgs e) =>
            PlatformView?.Post(MaterialTheme);

        void MaterialPlaceholder() => _material?.SetHint(Element?.Placeholder, PlatformView);

        void MaterialTheme() => _material?.ApplyTheme(Element?.TextColor, Element?.PlaceholderColor, PlatformView);

        void MaterialBackground() => _material?.ApplyBackgroundColor(Element?.BackgroundColor, Element?.TextColor, PlatformView);
    }
}
