using Android.Views;
using Microsoft.Maui.Handlers;
using Microsoft.Maui.Platform;
using Xappy.Content.Scenarios.OtherLogin.Controls;

namespace Xappy.Platforms.Android
{
    // Was Xappy.Droid.Renderers.PressableViewRenderer (a VisualElementRenderer<PressableView> registered with
    // [assembly: ExportRenderer]). As a handler: the same native touch subscription, made when the handler connects to
    // its platform view and removed when it disconnects. Like the renderer, the Touch event is left handled (the
    // Android binding's default), so the touch stays with this view.
    public class PressableViewHandler : ContentViewHandler
    {
        protected override void ConnectHandler(ContentViewGroup platformView)
        {
            base.ConnectHandler(platformView);
            platformView.Touch += Control_Touch;
        }

        protected override void DisconnectHandler(ContentViewGroup platformView)
        {
            platformView.Touch -= Control_Touch;
            base.DisconnectHandler(platformView);
        }

        void Control_Touch(object sender, global::Android.Views.View.TouchEventArgs e)
        {
            var element = VirtualView as PressableView;
            switch (e.Event.Action)
            {
                case MotionEventActions.Down:
                    element?.RaisePressed();
                    break;
                case MotionEventActions.Up:
                    element?.RaiseReleased();
                    break;
                default:
                    break;
            }
        }
    }
}
