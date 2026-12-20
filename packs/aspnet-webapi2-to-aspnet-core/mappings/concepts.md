---
when: phase=port|fix, mode=api
level: should
check: review
evidence: https://github.com/chsakell/spa-webapi-angularjs/blob/eab08c8c4003f9c4054b4656849d59b57510c57c/HomeCinema.Web/App_Start/WebApiConfig.cs
---
# ASP.NET Web API 2 to ASP.NET Core: concepts

Where each part of a Web API 2 service goes in ASP.NET Core. Rows are added from the port log as the port is proven.

## Routing

| id | ASP.NET Web API 2 | ASP.NET Core | Why |
|---|---|---|---|
| routing.01 | `config.MapHttpAttributeRoutes()` with `[RoutePrefix("api/movies")]` on the controller and `[Route("details/{id:int}")]` on the action, next to the conventional `api/{controller}/{id}` route | `[Route("api/movies")]` on the controller and `[Route("details/{id:int}")]` on the action; the conventional route only for the controllers it reached | Web API tries the attribute routes and the conventional route in one table, so a URL that misses every attribute route can still reach a controller by name; dropping the conventional route changes those answers. |
