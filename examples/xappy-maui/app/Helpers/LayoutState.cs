namespace Xappy
{
    // Xamarin.CommunityToolkit's StateLayout took a LayoutState enum; the .NET MAUI Community Toolkit's StateContainer
    // takes the state's key as a string, and an empty state (null) shows the normal content, as LayoutState.None did.
    public static class LayoutState
    {
        public const string None = null;
        public const string Loading = "Loading";
    }
}
