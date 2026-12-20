---
when: phase=port|fix, mode=app
level: must
check: review
evidence: Xamarin.Forms 5.0.0 sources (Xamarin.Forms.Material.Android/*), .NET MAUI release/10.0.1xx-sr13 sources (Handlers/View/ViewHandlerOfT.Android.cs, ViewHandlerExtensions.Android.cs, Platform/Android/WrapperView.cs, Visuals/VisualTypeConverter.cs), all opened; examples/xappy-maui/app/Platforms/Android; runs 50660531780, 50675538407, 50676601089
---
# Renderers and effects to handlers

| id | Xamarin.Forms 5 | .NET MAUI 10 | Why |
|---|---|---|---|
| renderers.01 | `[assembly: ExportRenderer(typeof(V), typeof(R))]`, `R : VisualElementRenderer<V>` subscribing to native events in its constructor | `H : ContentViewHandler` (or the control's handler), subscribe in `ConnectHandler`, unsubscribe in `DisconnectHandler`, register with `ConfigureMauiHandlers(h => h.AddHandler<V, H>())` | A handler is reused across platform views; events added in a constructor leak. Xamarin.Android's `Touch` event args are handled by default in both. |
| renderers.02 | `Visual="Material"` (Xamarin.Forms.Visual.Material) | MAUI has no Material visual: `VisualMarker.Material` is gone; the XAML value still converts to an internal marker named `MaterialVisual` | Check the effective visual by walking up `Parent` until a `Visual` that is not `MatchParent`, and match the marker by type name (the port's own `MaterialVisual` stands in where the original set it in code). |
| renderers.03 | `MaterialEntryRenderer` / `MaterialEditorRenderer`: a `TextInputLayout` (`Widget.MaterialComponents.TextInputLayout.FilledBox`) around the edit text, hint = placeholder, `MaterialColors` | subclass `EntryHandler` / `EditorHandler`; under Material create the edit text (`MauiAppCompatEditText`) in the inflated text field's context, return `true` from `NeedsContainer`, and in `SetupContainer` put the text field between MAUI's container and the edit text; port `MaterialColors`' rules as they are | Every Entry mapping keeps working on the edit text. The edit text needs `LinearLayout.LayoutParams` before it moves into the text field: with the container's plain params `TextInputLayout.onMeasure` throws a `ClassCastException` (run 50675538407). |
| renderers.04 | Xamarin.CommunityToolkit `TouchEffect` (an effect) | .NET MAUI Community Toolkit `TouchBehavior` in the view's `Behaviors` | Same commands and `PressedScale`. |
| renderers.05 | Xamarin.CommunityToolkit `StateLayout` (`LayoutState` enum, `StateView` elements, `AnimateStateChanges`) | `StateContainer` (string state key, `toolkit:StateView.StateKey` attached to the state's view, no animate flag) | Keep the enum's names as string constants; `None` is `null` (the normal content). |
| renderers.06 | a custom `Layout<View>` overriding `OnMeasure` and `LayoutChildren` | `Layout` with an `ILayoutManager` (`Measure`, `ArrangeChildren`) | Xamarin.Forms measured children without margins and placed them with `Layout(bounds)`; MAUI's `Measure` and `Arrange` include margins: take them out and add them back to keep the arithmetic. |
