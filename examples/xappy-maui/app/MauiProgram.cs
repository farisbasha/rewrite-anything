using CommunityToolkit.Maui;
using Microsoft.Maui.Foldable;
using Microsoft.Maui.Controls.Hosting;
using Microsoft.Maui.Hosting;
using SkiaSharp.Views.Maui.Controls.Hosting;

namespace Xappy
{
    // Replaces the Xamarin.Android head's MainActivity.OnCreate: Forms.Init, FormsMaps.Init, FormsMaterial.Init,
    // DualScreenService.Init and the ExportFont attributes of the shared project.
    public static class MauiProgram
    {
        public static MauiApp CreateMauiApp()
        {
            var builder = MauiApp.CreateBuilder();
            builder
                .UseMauiApp<App>()
                .UseMauiCommunityToolkit()
                .UseSkiaSharp()
                .UseFoldable()
                .UseMauiMaps()
                .ConfigureFonts(fonts =>
                {
                    // [assembly: ExportFont("fa-solid-900.ttf", Alias = "FontAwesome")] and ("FabMDL2.ttf", Alias = "Fabric")
                    fonts.AddFont("fa-solid-900.ttf", "FontAwesome");
                    fonts.AddFont("FabMDL2.ttf", "Fabric");
                })
                .ConfigureMauiHandlers(handlers =>
                {
                    // the original's Android custom renderer, as a handler
                    handlers.AddHandler<Content.Scenarios.OtherLogin.Controls.PressableView, Platforms.Android.PressableViewHandler>();
                    // Xamarin.Forms defaults that .NET MAUI changed, kept where the original relies on them
                    handlers.AddHandler<BoxView, Handlers.FormsBoxViewHandler>();
                    handlers.AddHandler<Shell, Platforms.Android.XappyShellRenderer>();
                    handlers.AddHandler<Frame, Platforms.Android.FormsFrameRenderer>();
                    handlers.AddHandler<ContentView, Platforms.Android.FormsContentViewHandler>();
                    // Visual="Material" (Xamarin.Forms.Visual.Material): the Material renderers as handlers
                    handlers.AddHandler<Entry, Platforms.Android.Material.MaterialEntryHandler>();
                    handlers.AddHandler<Editor, Platforms.Android.Material.MaterialEditorHandler>();
                    handlers.AddHandler<Button, Platforms.Android.FormsButtonHandler>();
                });
            // CollectionView item spacing as Xamarin.Forms placed it (see FormsItemSpacing)
            Microsoft.Maui.Controls.Handlers.Items.CollectionViewHandler.Mapper.AppendToMapping(
                nameof(StructuredItemsView.ItemsLayout),
                (handler, view) => Platforms.Android.FormsItemSpacing.Apply(handler.PlatformView, view.ItemsLayout));
            // IndicatorView: Xamarin.Forms' Android IndicatorViewRenderer, a LinearLayout, centred its dots
            // (SetGravity(GravityFlags.Center)); MAUI's MauiPageControl leaves them at the start and top
            Microsoft.Maui.Handlers.IndicatorViewHandler.Mapper.AppendToMapping("FormsIndicatorGravity",
                (handler, view) => handler.PlatformView.SetGravity(global::Android.Views.GravityFlags.Center));
            // Switch: the on/off text Xamarin.Forms' SwitchCompat gave accessibility services (see FormsSwitchAccessibility)
            Microsoft.Maui.Handlers.SwitchHandler.Mapper.AppendToMapping("FormsSwitchText",
                (handler, view) => Platforms.Android.FormsSwitchAccessibility.Apply(handler.PlatformView));
            // Switch size: MAUI's SwitchCompat takes the Material Components theme's switchStyle
            // (Widget.MaterialComponents.CompoundButton.Switch), which adds minWidth and minHeight of minTouchTargetSize
            // (48 dp); the original's Theme.AppCompat gave Widget.AppCompat.CompoundButton.Switch, without them
            Microsoft.Maui.Handlers.SwitchHandler.Mapper.AppendToMapping("FormsSwitchSize", (handler, view) =>
            {
                handler.PlatformView.SetMinWidth(0);
                handler.PlatformView.SetMinHeight(0);
                handler.PlatformView.SetMinimumWidth(0);
                handler.PlatformView.SetMinimumHeight(0);
            });
            // RadioButton with a ControlTemplate: no description made from its content (see FormsRadioButtonAccessibility)
            Microsoft.Maui.Handlers.RadioButtonHandler.Mapper.AppendToMapping("Semantics", (handler, view) =>
            {
                if (view is RadioButton radio && handler.PlatformView is global::Android.Views.View platformView)
                    Platforms.Android.FormsRadioButtonAccessibility.Apply(platformView, radio);
            });
            // Grid and StackLayout place children that are not Fill as Xamarin.Forms did (FormsLayoutManagers.cs)
            Microsoft.Extensions.DependencyInjection.ServiceCollectionServiceExtensions.AddSingleton<Microsoft.Maui.Controls.ILayoutManagerFactory, FormsLayoutManagerFactory>(builder.Services);
            return builder.Build();
        }
    }
}
