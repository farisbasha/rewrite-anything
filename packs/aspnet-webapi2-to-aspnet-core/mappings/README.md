# Mappings and their evidence

Every mapping in this pack must point at evidence: a proof run, a sample port, or an upstream doc.
A mapping without evidence is a guess and does not belong here. List each mapping file below with its
evidence. `rwa pack check` warns about a file with no evidence link, and the pack cannot be
`verified` until every file has one.

| Mapping | What it covers | Evidence |
|---|---|---|
| [concepts.md](concepts.md) | where each part of a Web API 2 service goes (routing first) | [the original's WebApiConfig.cs at the pin](https://github.com/chsakell/spa-webapi-angularjs/blob/eab08c8c4003f9c4054b4656849d59b57510c57c/HomeCinema.Web/App_Start/WebApiConfig.cs) |
| [original.md](original.md) | what the application, Web API 2 and the Mono host answer (`keep.*`, `host.*`) | [the original at the pin](https://github.com/chsakell/spa-webapi-angularjs/tree/eab08c8c4003f9c4054b4656849d59b57510c57c), A/A run [50659649676](https://github.com/farisbasha/rewrite-anything/actions/runs/50659649676), IIS probe runs [50424980126](https://github.com/farisbasha/rewrite-anything/actions/runs/50424980126) and [50664511722](https://github.com/farisbasha/rewrite-anything/actions/runs/50664511722) |
| [webapi.md](webapi.md) | the Web API pipeline on ASP.NET Core: routes, selection, binding, negotiation, errors, cache headers | [the port's WebApi folder](../../../examples/api-aspnet-webapi2-to-aspnet-core/port/WebApi/Pipeline.cs), [hosted proof run 50690113815](https://github.com/farisbasha/rewrite-anything/actions/runs/50690113815) |
| [auth.md](auth.md) | the Basic message handler and `[Authorize]` | [the port's handler](../../../examples/api-aspnet-webapi2-to-aspnet-core/port/Web/Infrastructure/HomeCinemaAuthHandler.cs), requests `auth/01-12` in [run 50690113815](https://github.com/farisbasha/rewrite-anything/actions/runs/50690113815) |
| [data.md](data.md) | EF6 behaviour EF Core lacks: literal `TOP`, no lazy load on new entities, validation on save, exception texts | [the port's Ef6Compat.cs](../../../examples/api-aspnet-webapi2-to-aspnet-core/port/Data/Ef6Compat.cs), runs [50688061715](https://github.com/farisbasha/rewrite-anything/actions/runs/50688061715) and [50688767456](https://github.com/farisbasha/rewrite-anything/actions/runs/50688767456) |
| [validation.md](validation.md) | FluentValidation 5.6 texts and semantics | [the port's FluentValidation56.cs](../../../examples/api-aspnet-webapi2-to-aspnet-core/port/Web/Infrastructure/Validators/FluentValidation56.cs), [run 50690113815](https://github.com/farisbasha/rewrite-anything/actions/runs/50690113815) |
| [build.md](build.md) | project, nullable, ICU for SqlClient | [the port's project](../../../examples/api-aspnet-webapi2-to-aspnet-core/port/HomeCinema.csproj), runs [50676859389](https://github.com/farisbasha/rewrite-anything/actions/runs/50676859389) and [50677283497](https://github.com/farisbasha/rewrite-anything/actions/runs/50677283497) |
