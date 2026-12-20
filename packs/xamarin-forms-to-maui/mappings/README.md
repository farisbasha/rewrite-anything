# Mappings and their evidence

| Mapping | What it covers | Evidence |
|---|---|---|
| [project.md](project.md) | the project, startup and API renames | [the Xappy port](../../../examples/xappy-maui/app), [Xamarin.Forms 5.0.0](https://github.com/xamarin/Xamarin.Forms/tree/5.0.0), [.NET MAUI release/10.0.1xx-sr13](https://github.com/dotnet/maui/tree/release/10.0.1xx-sr13) |
| [defaults.md](defaults.md) | Xamarin.Forms defaults that MAUI changed (spacing, BoxView, font sizes, capitals, toolbar, CollectionView cells, modals) | [BoxView.cs](https://github.com/xamarin/Xamarin.Forms/blob/5.0.0/Xamarin.Forms.Core/BoxView.cs), [Forms.cs](https://github.com/xamarin/Xamarin.Forms/blob/5.0.0/Xamarin.Forms.Platform.Android/Forms.cs), [ItemContentView.cs](https://github.com/xamarin/Xamarin.Forms/blob/5.0.0/Xamarin.Forms.Platform.Android/CollectionView/ItemContentView.cs), [MAUI styles.xml](https://github.com/dotnet/maui/blob/release/10.0.1xx-sr13/src/Core/src/Platform/Android/Resources/values/styles.xml), [layout migration](https://learn.microsoft.com/dotnet/maui/migration/layouts), Xappy runs 50664371195, 50669395373 |
| [renderers.md](renderers.md) | renderers, effects, the Material visual and custom layouts as handlers | [Xamarin.Forms.Material.Android](https://github.com/xamarin/Xamarin.Forms/tree/5.0.0/Xamarin.Forms.Material.Android), [VisualTypeConverter.cs](https://github.com/dotnet/maui/blob/release/10.0.1xx-sr13/src/Controls/src/Core/Visuals/VisualTypeConverter.cs), [the port's handlers](../../../examples/xappy-maui/app/Platforms/Android) |
| [libraries.md](libraries.md) | community packages and their MAUI successors | NuGet metadata of the packages named, [Xappy.csproj](../../../examples/xappy-maui/app/Xappy.csproj) |

The build rules of the original are in [checklists/pre-port.md](../checklists/pre-port.md).
