---
when: phase=plan|port|fix, mode=api, area=routing|auth|errors|data
level: must
check: review
evidence: https://github.com/chsakell/spa-webapi-angularjs/tree/eab08c8c4003f9c4054b4656849d59b57510c57c
---
# What the original does that a port must keep

Read in the original at its pin and proven on it. The original ran on both hosts below; the A/A run 50659649676 (Mono,
587 of 587) and the IIS probe runs 50424980126 and 50664511722 are the measurements. Rows `keep.*` are the
application and Web API 2. Rows `host.*` belong to the host the proof uses, **Mono 6.12.0.182 with xsp4 4.7.1**, and
not to Web API 2: on IIS the same application answers those cases differently. A port of an application that runs on
IIS must take the IIS answer (column "On IIS"), not the Mono one. In the port every `host.*` row is in one file,
`examples/api-aspnet-webapi2-to-aspnet-core/port/MonoHost.cs`, so it can be swapped.

## The application and Web API 2

| id | The original | Why it matters |
|---|---|---|
| keep.01 | `HomeCinemaAuthHandler` is a `DelegatingHandler`: it reads `Authorization`, drops every `Basic` in it (`Replace("Basic","")`) and decodes the rest. A user it finds is the principal. Bad credentials give 401 with no body. An empty value, bad base64, or a value with no `:` gives 403 with no body (its catch-all). A request without the header passes on. | It runs for every Web API route, `[Authorize]` or not, so bad credentials on a public action are 401 (`auth/10`). A lower-case `basic` is not removed and fails base64, so it gets 403 (`auth/09`). |
| keep.02 | `[Authorize(Roles = "Admin")]` with no user gives 401 `{"Message":"Authorization has been denied for this request."}` and no `WWW-Authenticate` | ASP.NET Core's challenge sends no body, or redirects. |
| keep.03 | Every answer Web API writes carries `Cache-Control: no-cache`, `Pragma: no-cache`, `Expires: -1` (WebHost `HttpControllerHandler.CopyResponseAsync` with no cache control set) | Compared on every response since #502. |
| keep.04 | The JSON is Json.NET 6 with Web API's settings: PascalCase, ISO dates with the fraction's trailing zeros dropped, `null` for a missing record (`movies/21` answers 200 `null`) | ASP.NET Core's default JSON (System.Text.Json, web defaults) writes camelCase names (defect `stj-camel-case`). |
| keep.05 | `Accept: application/xml` gets `DataContractSerializer` XML with the data-contract names and namespaces. An anonymous type cannot be written as XML, so it falls back to JSON. | `negotiation/01-05`. |
| keep.06 | A missing controller, action or method gives Web API's 404 `No HTTP resource was found that matches the request URI '…'` or a 405 with `Allow`. HEAD on a GET-only action is 405. | ASP.NET Core's routing answers an unmatched URL with an empty 404. A port that adds HEAD to its GET actions answers 200 (defect `head-on-get`). |
| keep.07 | Every exception the controllers catch is written to the `Error` table (`Message`, `StackTrace`, `DateCreated`), then answered as 400 (a `DbUpdateException`, with the inner message) or 500 (any other, with `ex.Message`) | The database table `errors` is compared. |
| keep.08 | Registering a user name that exists throws inside `MembershipService` and answers 500 with the exception text, not 400 | `account/12`. |
| keep.09 | Paged lists answer `{Page, Count, TotalPages, TotalCount, Items}` (`PaginationSet`) with `TotalPages = (int)Math.Ceiling((decimal)total / size)` | `customers/03`. |
| keep.10 | Validation errors from the controllers' `ModelState`: key `movie.Title`, the parameter name, then the property; FluentValidation 5.6 texts (`'Title' should not be empty.`) | Keys without the prefix and current FluentValidation's `NotEmpty` text, `must not be empty` (`EnglishLanguage.cs` on its main branch, release 12.2.0), are both caught (defects `modelstate-key-without-prefix`, `fluentvalidation-new-texts`). |

## The Mono host

| id | Mono 6.12 / xsp4 4.7.1 | On IIS | Source |
|---|---|---|---|
| host.01 | A bodiless answer (the handler's 401 and 403, `CreateResponse(OK)`) carries `Content-Type: text/html` | no `Content-Type` | Mono `HttpResponse.cs:69`, `713-724` |
| host.02 | The request path is canonicalised before routing: `//` and `.` are dropped, `..` pops a segment | IIS keeps `//` | `HttpRequest.cs:495`, `UrlUtils.cs:169-213` |
| host.03 | A URL no route takes: GET and HEAD get Mono's 404 page `Path '…' was not found.`; POST gets the 500 "Runtime Error" page; other methods get 405. A URL the MVC route takes gets 404 "No virtual path information available." with `ASP.NET_SessionId`. These pages carry `Cache-Control: private` and `X-AspNet-Version`. | IIS's own 404.0 page | machine `web.config:84-85`, `DefaultHttpHandler.cs:85-94`, `StaticFileHandler.cs:73-74`, `HttpException.cs:148-199` |
| host.04 | A null dereference's `NullReferenceException.Message` has no final full stop. An `ArgumentException` is `message\nParameter name: x`. | `.` at the end; `\r\n` | `mono/mini/mini-exceptions.c:2568-2572`, referencesource `argumentexception.cs:70-80` |
| host.05 | Requests through the rig's proxy are not local, so `MessageDetail` and `ExceptionMessage` are left out (`customErrors` default `RemoteOnly`) | the same for a remote client | `HttpControllerHandler`, `HttpError.cs:79-117` |
