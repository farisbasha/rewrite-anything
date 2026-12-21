---
when: phase=scaffold|port|fix, mode=api, area=auth
level: must
check: G16
evidence: examples/api-aspnet-webapi2-to-aspnet-core/port/Web/Infrastructure/HomeCinemaAuthHandler.cs
---
# A Web API 2 message handler for Basic auth, and `[Authorize]`, on ASP.NET Core

Evidence: the port's `HomeCinemaAuthHandler.cs` and the `AuthorizeAttribute` in `WebApi/Pipeline.cs`; Web API 5.2.2
`AuthorizeAttribute.cs`; the requests `auth/01-12` (all passing in run 50690113815); the defects named in each row.

| id | Web API 2 | ASP.NET Core | Why |
|---|---|---|---|
| auth.01 | A `DelegatingHandler` that reads `Authorization` with plain string handling (`Replace("Basic","")`, base64, `Split(':')`) and sets the principal | Keep the original's string handling line by line, in a function the Web API layer calls after route matching (`webapi.03`). Do not swap it for a header parser or an ASP.NET Core authentication handler without checking each answer in `auth.02`. | The original's `Replace("Basic","")` is case-sensitive: a lower-case `basic …` fails base64 and answers 403; a case-insensitive scheme check signs in (defect `scheme-case-insensitive`). Malformed credentials are 403 in the original; a port that answers 401 for them, as a challenge would, is caught (defect `malformed-credentials-401`). |
| auth.02 | The handler answers on its own: 401 with no body for bad credentials; 403 with no body for an empty value or any exception | Return the response from the handler and stop | The empty answers carry the host's default content type (`host.01` of `original.md`). |
| auth.03 | `[Authorize(Roles = "Admin")]`: skipped under `[AllowAnonymous]`; otherwise the user must be authenticated and in one of the comma-separated roles; else 401 `Authorization has been denied for this request.` | An authorization filter of your own that does exactly that and writes the `HttpError`. ASP.NET Core's `[Authorize]` writes no `HttpError` body. | `auth/01`, `auth/02` |
| auth.04 | `Thread.CurrentPrincipal` and `HttpContext.Current.User` set to a `GenericPrincipal` | `HttpContext.User`; a `GenericPrincipal` is a `ClaimsPrincipal` on .NET, so `IsInRole` keeps working | none |

Calibrated: ASP.NET Web API 5.2.2, ASP.NET Core 10.0.
