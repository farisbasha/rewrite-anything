---
when: phase=scaffold|port|fix, mode=api, area=routing|errors|headers|serialization
level: must
check: G16
evidence: examples/api-aspnet-webapi2-to-aspnet-core/port/WebApi/Pipeline.cs
---
# The Web API 2 pipeline on ASP.NET Core

Where a Web API 2 service's answers come from, and what ASP.NET Core MVC answers instead. Evidence:
- the port's `WebApi/Pipeline.cs`, `WebApi/Formatting.cs`, `WebApi/HttpError.cs`, `WebApi/Messages.cs`, each citing the
  AspNetWebStack v3.2.2 file it follows;
- the hosted runs named in each row (PORT-LOG.md);
- the planted defects named in each row.

The short version: when the clients depend on Web API's exact statuses and bodies, MVC's action selection, binding,
formatters and error writer cannot be configured into them. Keep the controllers and the attribute routes, and put
a small Web API layer in front of the actions.

| id | Web API 2 | ASP.NET Core | Why |
|---|---|---|---|
| webapi.01 | `MapHttpAttributeRoutes()` and then `api/{controller}/{id}` in one route table. A URL that misses every attribute route can still reach a controller by name. An action with an attribute route is never reached through the conventional route. | Keep `[Route]` on the actions. Map the conventional route too, but let one middleware pick its action (controller by name ignoring case, then the action). Register that route with a constraint that fails for every request but passes when there is no request, because MVC checks constraints without a request when it builds the endpoints (`DefaultRoutePatternTransformer.cs:206`). | A constraint that is always false left the route with no endpoints: `/api/genres` answered 404 (PORT-LOG entry 6). |
| webapi.02 | Action selection (`ApiControllerActionSelector`): candidates whose required simple parameters are in the route or query, then the method. No candidate gives 404 `No HTTP resource was found that matches the request URI '{uri}'.`; a candidate for another method gives 405 with `Allow`. | Select the same way before the action runs, and answer with Web API's `HttpError`. Never let MVC answer 404 or 405 for an `api/` URL. | ASP.NET Core's routing answers an unmatched URL with an empty 404. HEAD added to a GET action answers 200 where Web API answers 405 (defect `head-on-get`). |
| webapi.03 | Message handlers (`DelegatingHandler`) run after a Web API route matched and before controller selection, for public actions too | Call the handler from that same middleware, after route matching; not as ASP.NET Core authentication, not as an `[Authorize]` filter | `auth.01`; defect `handler-only-on-authorize`. |
| webapi.04 | A complex parameter binds from the body through the formatter the `Content-Type` names. No `Content-Type` means `application/octet-stream`, and no formatter for it gives 415, unless the body is empty. A Json.NET error becomes a `ModelState` entry keyed by the parameter name plus the JSON path. | A binder of your own (`WebApiBinderProvider`) that reads the body with Json.NET as Web API does. Switch off MVC's model validation (`ModelValidatorProviders.Clear()`), because MVC's validator walked the request object and read `Request.Form`. | `/api/genres` answered 500 with MVC validation on (PORT-LOG entry 7). Key without the prefix: defect `modelstate-key-without-prefix`. |
| webapi.05 | `DefaultContentNegotiator` over JSON, XML and two form formatters. `Accept` with quality values, `text/plain` falls back to JSON, `X-Requested-With: XMLHttpRequest` means JSON. XML is `DataContractSerializer` with the declared type. | The negotiator written out, as `port/WebApi/Formatting.cs` does, following `DefaultContentNegotiator.cs`. The port does not try MVC's own output formatters, so this proof does not show where they would differ. | `negotiation/01-05`; defects `no-xml-formatter`, `stj-camel-case`. |
| webapi.06 | Json.NET with Web API's settings: default contract resolver (PascalCase), `MissingMemberHandling.Ignore`, ISO dates, UTF-8 without BOM | Newtonsoft.Json directly with the same settings | System.Text.Json writes camelCase (defect `stj-camel-case`). |
| webapi.07 | Errors are `HttpError`: `{"Message": …}`, `ModelState` as an ordered, case-insensitive dictionary, `MessageDetail` and `ExceptionMessage` only for a local request | An `HttpError` type of your own, never `ProblemDetails` | `ProblemDetails` changes every error body. |
| webapi.08 | WebHost writes `Cache-Control: no-cache`, `Pragma: no-cache`, `Expires: -1` on every Web API answer with no cache control of its own | Set the three headers where the response is written. `-1` and `0` both read as expired (#645), so the judge does not tell them apart. | Defect `no-webhost-cache-headers` (caught) and `expires-zero` (missed, predicted). |
| webapi.09 | An unhandled exception gives 500 `{"Message":"An error has occurred."}` | An exception filter that writes that `HttpError` | The developer exception page or an empty 500 differs. |
