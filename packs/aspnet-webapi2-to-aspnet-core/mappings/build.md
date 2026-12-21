---
when: phase=scaffold|port|fix, mode=api, area=build
level: should
check: G16
evidence: examples/api-aspnet-webapi2-to-aspnet-core/port/HomeCinema.csproj
---
# Building and hosting the port

Evidence: the port's `HomeCinema.csproj`, `Program.cs` and the proof's `rig/Dockerfile.new`, and the hosted runs named
in each row (PORT-LOG.md).

| id | .NET Framework | ASP.NET Core 10 | Why |
|---|---|---|---|
| build.01 | Four projects (Entities, Data, Services, Web), `packages.config`, Autofac per request | One SDK-style `Microsoft.NET.Sdk.Web` project; `AddScoped` for what Autofac registered `InstancePerRequest` | The repositories, the unit of work and the membership service share the request's `DbContext`, as before. |
| build.02 | No nullable annotations (C# 5) | `<Nullable>disable</Nullable>` and `SuppressImplicitRequiredAttributeForNonNullableReferenceTypes = true` | With nullable reference types on, MVC treats every non-nullable reference property as `[Required]`; the original has no such rule. Both settings keep that off. |
| build.03 | none | Leave `InvariantGlobalization` off: `Microsoft.Data.SqlClient` refuses to start in invariant mode ("Globalization Invariant Mode is not supported") | Run 50677283497, PORT-LOG entry 2. |
| build.04 | `config.Formatters`, `WebApiConfig.Register` | `builder.WebHost.ConfigureKestrel(…)` needs `using Microsoft.AspNetCore.Hosting` with `ImplicitUsings` off | Run 50676859389, PORT-LOG entry 1. |

Calibrated: .NET SDK 10.0, Microsoft.EntityFrameworkCore.SqlServer 10.0.16.
