# Pre-registration: aspnet-webapi2-to-aspnet-core

Written before any port file exists and committed on its own. After the port starts, sections above "Amendments" stay
as they are; changes go under "Amendments". Cards: `harness/contrib/pack/1-original.md` and
`harness/contrib/pack/2-prereg.md`.

## Application

- Repository: https://github.com/chsakell/spa-webapi-angularjs
- Commit: eab08c8c4003f9c4054b4656849d59b57510c57c (the newest commit, 14 Jul 2019)
- Licence: MIT, file `licence` at that commit (lower case, British spelling; the README links it as "MIT license")
- What it is and who uses it: HomeCinema, the sample of the blog series and free e-book "Building Single Page
  Applications using Web API and AngularJS" (Christos Sakellarios), a movie-rental back office: ASP.NET Web API 2
  (5.2.2) on .NET Framework 4.5, Entity Framework 6.1.3 code-first on SQL Server, Autofac, AutoMapper 3,
  FluentValidation 5.6, a Basic-auth message handler with roles. 250 stars and 224 forks on GitHub (20 Dec 2026).
- Size: 8 Web API controllers with 29 actions (Account, Customers, Genres, Movies, MoviesExtended, Rentals, RentalsExtended, Stocks,
  plus the MVC Home page that serves the SPA), attribute-routed (`[RoutePrefix]`, `[Route]` with
  `int` constraints, defaults and optional segments) plus the conventional `api/{controller}/{id}` route; model
  validation through `IValidatableObject` and FluentValidation; `[Authorize(Roles = "Admin")]` with `[AllowAnonymous]`
  actions; a `DelegatingHandler` that reads Basic credentials; EF6 with lazy loading and a unit of work.
- Candidates you looked at and why you did not use them:
  - dotnet-architecture/eShopModernizing (MIT, the sample the wanted entry names for the MVC pair): an MVC 5 and Web
    Forms application with three small Web API controllers and no authentication; archived. Better for
    `aspnet-mvc-to-aspnet-core`.
  - DanWahlin/CustomerManager (MIT, 700 stars): one Web API controller plus Breeze; too small.
  - tjoudeh/AngularJSAuthentication (1,167 stars) and tjoudeh/AspNetIdentity.WebApi: no licence file.
  - VeronicaWasson/BookService (the Microsoft tutorial, Web API 2 + EF6): no licence, archived.
  - aspnet/samples, OData/ODataSamples: licence not detected by GitHub (NOASSERTION), and single-feature samples.
  - NuGet/NuGetGallery, exceptionless/Exceptionless (Apache-2.0): large, need Azure storage or Elasticsearch.

## Proof kind and setup

- Kind: api (`harness/contrib/pack-api.md`).
- **Where the original runs (feasibility, measured before this file).** .NET Framework needs Windows; the proof
  workflows run Linux containers. Both hosts were tried on GitHub-hosted runners with the same pin:
  - Windows Server 2022 runner, .NET Framework 4.8, IIS Express, SQL Server LocalDB (scratch workflow on branch
    `aspnet-core/probe`, runs 50424980126 and 50664511722): builds (with the `Microsoft.NETFramework.ReferenceAssemblies.net45`
    package) and answers; two runs of the 109 hand-written requests differ in 8, all from the running clock
    (timestamp precision) and the random GUIDs a fresh seed writes.
  - Linux, Mono 6.12.0.182 (Debian 10 image, pinned by digest), the site served by xsp4 4.7.1 (Mono's System.Web),
    built with Mono's msbuild, SQL Server 2022 CU27 (Linux container, pinned by digest): builds after two rig-side
    steps that change no file of the original (symlinks for the HintPaths written with another case, and the web
    targets from their NuGet package); `rwa prove api` with the original on both sides (A/A, the corpus below,
    probes on, one noise run) gave **587 of 587 items, 0 findings, noise floor 0 of 537 requests** (run 50659649676).
  - **The reference is the Mono host**, because it runs inside the proof workflow next to the port with one frozen
    clock and one database snapshot. Mono runs the same Web API, Json.NET, EF6, Autofac, AutoMapper and
    FluentValidation assemblies from NuGet; what differs is the host and the base class library. Measured on the same
    109 requests (Mono from 127.0.0.1 against IIS Express on localhost, run 50664511722 against 50659649676), the
    differences that do not come from the clock or the seed GUIDs are: `Content-Type: text/html` on bodiless 401,
    403 and 200 answers (Mono's HttpResponse default; IIS sends none), xsp4's 404 page for a URL no route matches
    (IIS sends its own page), `X-AspNet-Version` and an `ASP.NET_SessionId` cookie on that page, and two BCL
    exception texts (`NullReferenceException` without its final full stop, `\n` for `\r\n` in an
    `ArgumentOutOfRangeException`). The port matches the original **as hosted here**; each of these answers is kept in
    one file of the port and in `mappings/original.md` as a property of the Mono host, never as a Web API 2 rule,
    and no planted defect uses the IIS answer as its "wrong" value. A Windows-runner original would need a judge job
    on Windows (a workflow change for a maintainer); the measurements above are what that would change.
- Rig: one SQL Server 2022 container holds a database per side. The original's own seed runs once per `up`
  (its migrations `Configuration` with automatic migrations switched on, as the README's "add-migration initial;
  update-database" makes; MockData's static `Random` seeded with a fixed value so the 100 customers have the same
  names every time; `Guid.NewGuid` stays random and the judge masks UUIDs), then one backup; every reset restores that
  backup into the side's database. Both sides run under one frozen clock (libfaketime, `2026-06-01 12:00:00`, the
  Symfony and CodeIgniter rigs' setting) because `DateTime.Now` is written into rentals, users and customers and
  Json.NET drops a fraction's trailing zeros. An nginx proxy gives each side its own address and sends
  `Host: homecinema.test` to both, because Web API writes the request URI into its 404 messages.
- Port: ASP.NET Core 10 (net10.0) with **controllers** (the attribute routes carry over one to one), Entity Framework
  Core 10 on SQL Server over the same schema (the side's restored copy of the seed), Json.NET through
  `AddNewtonsoftJson` (the original's contract: PascalCase, its date format, `null` for a missing record) and the
  `DataContractSerializer` XML formatters (Web API 2 answers XML to `Accept: application/xml`); FluentValidation with
  the 5.6 message texts; the Basic handler as middleware in front of routing and the roles through ASP.NET Core
  authorization; the Web API WebHost cache headers (`Cache-Control: no-cache`, `Pragma: no-cache`, `Expires: -1`) and
  error bodies (`HttpError`: `Message`, `ModelState`, `MessageDetail` only for local requests) as small middleware and
  filters, each with the Web API 5.2.2 source it follows. The texts the port writes come from the sources of the
  pinned versions (FluentValidation 5.6.2 `Messages.resx`, Web API 5.2.2 `SRResources.resx`), not from the captures.
- Runner: GitHub-hosted ubuntu runners (workflow "API proof (hosted)"; planted defects "API seeded defects (hosted)").

## What will be compared

109 hand-written requests in the proof config (`examples/api-aspnet-webapi2-to-aspnet-core/homecinema.api.json`), the
generated probes (up to 8 per request), seven logical tables read from each side's database, and an access matrix of
GET requests by anonymous, the seeded admin and a second registered user. Headers: the judge's default list since #502
(every header a client acts on, `Expires` read as a relative date since #645), content-type parameters and cookies.

| Id | Request or state | How it is reached | Why it matters |
|---|---|---|---|
| R1 | Public reads: genres, latest movies, movie pages with page, size and filter | `genres/*`, `movies/01-13` | route defaults and optional segments, `int` constraints (a non-int page is 404), division by zero and a negative `Take` (500 with the exception text), ordering |
| R2 | Content negotiation | `negotiation/01-05` | Web API's XML formatter (`DataContractSerializer` names and namespaces), a browser `Accept`, `text/plain` falling back to JSON |
| R3 | The Basic handler and `[Authorize(Roles = "Admin")]` | `auth/01-12` | anonymous 401 with Web API's message, wrong password 401 with no body, malformed or empty credentials 403, a lower-case scheme, bad credentials on a public action, `user:pass:extra` |
| R4 | Account: login and registration | `account/01-15` | login always 200 with `success`, model validation 400, a duplicate user name 500 with the exception text, a form or text body (415), broken JSON |
| R5 | Movies: details, add, update, both controller variants | `movies/20-36` | `null` for a missing movie, FluentValidation messages and `ModelState` keys, stocks created with a movie, `NotFound` from `CreateErrorResponse`, an empty body |
| R6 | Stocks | `stocks/01-03` | an empty list for a missing movie, anonymous 401 |
| R7 | Customers: search, details, register, update | `customers/01-17` | pagination object, the filter, validation messages as a JSON array, the duplicate check, update of a missing customer (500) |
| R8 | Rentals: rent, return, history | `rentals/01-15` | a taken stock 400, missing customer 404, stock availability after return, the total history, the "extended" controller pair |
| R9 | Routing and errors | `errors/01-12` | unknown controller and action, 405 with `Allow`, HEAD and OPTIONS, trailing slash, upper case, double slash, a non-API URL (the host's 404) |
| R10 | Response headers | every response | the WebHost cache headers, `Content-Type` and its charset, `Allow`, `WWW-Authenticate` (none is sent) |
| R11 | Database after the run | users (with roles), customers, movies, stocks, rentals, errors (the `Error` table the controllers write on every exception), genres | rows written, availability flags, the logged exception messages |
| R12 | Access matrix | GET requests by anonymous, admin and a second registered user | no door opened or closed |

## Pass criteria

- Every item of the report passes with the project's default thresholds (`failOn: any`), no waiver, no normalisation
  beyond the judge's defaults.
- The noise floor (one extra run of the original) is measured and reported as it is; the A/A run above says 0.
- At least 12 planted defects with the shared runner (`scripts/api-proof/mutants.mjs`), each caught or missed with a
  reason. Written now, with the result predicted before any run:

| Defect | What it plants | Predicted |
|---|---|---|
| `stj-camel-case` | System.Text.Json, ASP.NET Core's default, instead of Json.NET: camelCase names | caught (every JSON body) |
| `no-xml-formatter` | the XML formatters left out: `Accept: application/xml` gets JSON | caught (`negotiation/01`) |
| `fluentvalidation-new-texts` | FluentValidation's current default messages ("must not be empty") instead of 5.6's ("should not be empty") | caught (`movies/23`) |
| `modelstate-key-without-prefix` | `ModelState` keys without the parameter name (`Title` for `movie.Title`), ASP.NET Core's default | caught (`movies/23`) |
| `handler-only-on-authorize` | the Basic credentials read only for `[Authorize]` actions, so bad credentials on a public action pass | caught (`auth/10`) |
| `malformed-credentials-401` | malformed or empty Basic credentials answered 401, as ASP.NET Core's authentication handlers do, instead of 403 | caught (`auth/05`, `auth/06`) |
| `scheme-case-insensitive` | the scheme parsed case-insensitively (`AuthenticationHeaderValue`), so `basic ...` signs in | caught (`auth/09`) |
| `no-webhost-cache-headers` | `Cache-Control`, `Pragma` and `Expires` left out | caught (every answer) |
| `missing-movie-404` | a missing movie answered 404 instead of 200 `null` | caught (`movies/21`) |
| `total-pages-floor` | `TotalPages` rounded down | caught (`customers/03`) |
| `rent-taken-stock` | renting a stock that is out succeeds | caught (`rentals/02`) |
| `duplicate-user-400` | a duplicate user name answered 400 instead of the original's 500 with the exception text | caught (`account/12`) |
| `errors-not-logged` | exceptions not written to the `Error` table | caught (database `errors`) |
| `head-on-get` | HEAD answered for GET actions (Web API 2 answers 405) | caught (`errors/05`) |
| `expires-zero` | `Expires: 0` instead of `-1` | missed: both are invalid dates, which a client reads as "already expired"; the judge compares `Expires` as a relative date (#645) |
| `utc-now` | `DateTime.UtcNow` where the original writes `DateTime.Now` | missed: both containers run in UTC, so the two clocks agree |

- A hosted run on a GitHub runner, and the ledger run from `main` only when every item passes.

## Not compared

- The AngularJS SPA, the MVC `Home` page, bundling and static files: the proof is about the API.
- The image upload (`images/upload`, multipart): no request sends a file (the upload writes into the site's folder).
- The IIS host. The reference is Web API 2 hosted by xsp4 on Mono (see "Where the original runs"); answers the IIS
  host writes differently are listed there and in `mappings/original.md`, not proven.
- Headers outside the judge's default list (`Date`, `Server`, `Content-Length`, `Connection`, `X-AspNet-Version`,
  `X-Powered-By`).
- Load, latency, memory, start time, concurrent requests.
- Methods other than GET in the access matrix.
- Another database engine: SQL Server on both sides.

## Amendments

<!-- Empty until the port starts. Each change after that: date, what changed, why. Never change a criterion to fit a result. -->

No request, table, criterion or planted defect changed. Changes to the setup and the design:

1. 2026-12-20, port design. The port keeps controllers and routing, but MVC does not select the actions, bind the
   bodies, negotiate the formats or write the errors, and Json.NET is not plugged in through `AddNewtonsoftJson`.
   Instead a small re-implementation of Web API 5.2.2 runs on top of ASP.NET Core (`port/WebApi/`, each part citing
   the AspNetWebStack v3.2.2 file it follows). Why: MVC's action selection, body binding (415 rules, `ModelState`
   keys), output formatters and `ProblemDetails` give other statuses and bodies on R3, R4, R5 and R9. The
   `AddNewtonsoftJson` formatters also negotiate differently from Web API's `DefaultContentNegotiator` on R2. The
   Basic handler runs where Web API runs message handlers (after route matching, before controller selection), not
   as ASP.NET Core authentication. EF6 behaviour the answers depend on (validation on save, the `DbUpdateException`
   text, the negative `Skip`/`Take` checks, a literal `TOP`, no lazy loading of an entity created with `new`) is
   in `port/Data/Ef6Compat.cs` and `port/Entities/`.
2. 2026-12-20, rig. The frozen clock also sets `FAKETIME_FORCE_MONOTONIC_FIX=0`. libfaketime 0.9.10 turns its
   `pthread_cond_timedwait` fix on by itself on glibc 2.30 and newer, which the .NET 10 image has (2.39). With the
   fix on, every timed wait in .NET returned at once, and SqlClient timed out before it connected. The old image
   (glibc 2.28) already has the fix off, so the switch changes nothing there. The clock stays frozen at the same
   instant on both sides. See PORT-LOG.md.
3. 2026-12-21, rig. **The database reads were empty until this date**, on both sides, in the A/A run 50659649676 and
   in every proof run before 50695314172. The rig's query helper (`rig/sqlq.py`, renamed `rig/mssql.py` because the shared SQLite rig test reads every `rig/sqlq.py`) skipped two header lines that
   `sqlcmd -y 0` does not print, so the JSON was never read, and it answered "no rows" instead of failing. The seven
   `db:*` items passed with 0 rows each: the A/A result "587 of 587" above covers the answers and the access matrix,
   not the tables. The helper now fails on any output it cannot read and logs each read (`mssql.log` in the run's
   logs). From run 50695314172 on, the tables are read (4 users, 101 customers, 17 movies, 17 stock rows, 2 rentals,
   4 error messages, 7 genres on each side) and compared. Found through the planted defect `errors-not-logged`,
   which the first defect run (50691379482) missed with 0 rows on both sides.
4. 2026-12-21, result, not a change. The prediction for `utc-now` was wrong: it is caught (run 50695849455). Json.NET
   writes a `DateTime` of kind Local with an offset (`+00:00`) and one of kind Utc with `Z`, and the judge keeps a
   timestamp's shape. The table above and `expectedCaught: false` in `rig/mutants.json` stay as predicted, so the
   defect workflow reports this one row as unexpected (exit 2) on every rerun.
