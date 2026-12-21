# Mono host fragments

The four `.html` files here are copied byte for byte from Mono 6.12.0.182
(`https://github.com/mono/mono/tree/mono-6.12.0.182/mcs/class/System.Web/resources`), MIT licence
(`https://github.com/mono/mono/blob/mono-6.12.0.182/LICENSE`, "Copyright (c) .NET Foundation and Contributors" and
the Mono authors). Mono's System.Web embeds them as the exception page template
(`mcs/class/System.Web/System.Web/DefaultExceptionPageTemplate.cs`). They are a property of the host the original runs
on in the rig (xsp4 on Mono), not of ASP.NET Web API; `MonoHost.cs` renders them the way
`ExceptionPageTemplate.Render` and `HttpException.GetHtmlErrorMessage` do.
