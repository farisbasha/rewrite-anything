# Planted defects

Sixteen realistic Web API 2 to ASP.NET Core porting mistakes, written and predicted in [PREREG.md](PREREG.md) before
any defect run, planted one at a time with the shared runner (`rig/mutants.json` of the proof folder) on the final port
and the 109-request corpus. Scored from hosted run
[50695849455](https://github.com/farisbasha/rewrite-anything/actions/runs/50695849455) (workflow "API seeded defects
(hosted)", `--no-probes --noise-runs 0` per defect, port and rig at commit 43c0cfe5): **15 of 16 caught**. The
unmodified port, run first, had no finding.

- `expires-zero` was predicted missed and is missed, for the reason given.
- `utc-now` was predicted missed and is caught: the prediction was wrong (row below).
- An earlier run, [50691379482](https://github.com/farisbasha/rewrite-anything/actions/runs/50691379482), caught 13 of
  16. It missed `errors-not-logged`, because the rig read no table rows on either side, and
  `modelstate-key-without-prefix`, because its patch changed the keys of Json.NET read errors, not the validation
  keys PREREG describes. Both were fixed before the scored run: the rig's reads (PREREG amendment 3, PORT-LOG entry
  10) and the patch (PORT-LOG entry 11). No patch was changed after the scored run.

| Id | Defect | Where | Expected finding | Result | Why missed |
|---|---|---|---|---|---|
| `stj-camel-case` | System.Text.Json, ASP.NET Core's default, writes the JSON bodies instead of Json.NET: camelCase property names | `port/WebApi/Formatting.cs` | a finding; seen: 87 finding(s): rentals: 2 row(s) stored by aspnetcore that webapi2 does not store | caught |  |
| `no-xml-formatter` | the XML formatters left out: `Accept: application/xml` gets JSON | `port/WebApi/Formatting.cs` | a finding; seen: 3 finding(s): GET /api/genres: content type is "application/json" on aspnetcore, "application/xml" on webapi2 | caught |  |
| `fluentvalidation-new-texts` | FluentValidation's current NotEmpty message ("must not be empty") instead of 5.6's ("should not be empty") | `port/Web/Infrastructure/Validators/FluentValidation56.cs` | a finding; seen: 3 finding(s): POST /api/customers/register: error body wording differs (status 400) | caught |  |
| `modelstate-key-without-prefix` | validation errors in ModelState under the property name alone (`Title` for `movie.Title`), as ASP.NET Core writes them | `port/WebApi/Pipeline.cs` | a finding; seen: 3 finding(s): POST /api/movies/add: error body shape differs (status 400) | caught |  |
| `handler-only-on-authorize` | the Basic credentials read only after action selection and only for actions that need authorization ([Authorize] without [AllowAnonymous]), on the conventional route: bad credentials on a public action pass | `port/WebApi/Pipeline.cs` | a finding; seen: 2 finding(s): GET /api/genres returns 200 on aspnetcore; webapi2 returns 401 | caught |  |
| `malformed-credentials-401` | malformed or empty Basic credentials answered 401, as ASP.NET Core's authentication handlers do, instead of 403 | `port/Web/Infrastructure/HomeCinemaAuthHandler.cs` | a finding; seen: 6 finding(s): GET /api/movies/details/1 returns 401 on aspnetcore; webapi2 returns 403 | caught |  |
| `scheme-case-insensitive` | the scheme matched case-insensitively, as AuthenticationHeaderValue parsing does, so `basic ...` signs in | `port/Web/Infrastructure/HomeCinemaAuthHandler.cs` | a finding; seen: 2 finding(s): GET /api/movies/details/1 returns 200 on aspnetcore; webapi2 returns 403 | caught |  |
| `no-webhost-cache-headers` | Web API's `Cache-Control`, `Pragma` and `Expires` headers left out (ASP.NET Core writes none) | `port/WebApi/Messages.cs` | a finding; seen: 315 finding(s): POST /api/Account/authenticate: header cache-control is "(absent)" on aspnetcore, "no-cache" on webapi2 | caught |  |
| `missing-movie-404` | a missing movie answered 404 instead of 200 with `null` | `port/Web/Controllers/MoviesControllers.cs` | a finding; seen: 4 finding(s): GET /api/movies/details/9999 returns 404 on aspnetcore; webapi2 returns 200 | caught |  |
| `total-pages-floor` | `TotalPages` rounded down (integer division) instead of up | `port/Web/Controllers/CustomersController.cs` | a finding; seen: 1 finding(s): GET /api/customers/search/1/10/o: value of `TotalPages` differs | caught |  |
| `rent-taken-stock` | renting a stock that is already rented out succeeds | `port/Web/Controllers/RentalsControllers.cs` | a finding; seen: 6 finding(s): rentals: 1 row(s) stored by aspnetcore that webapi2 does not store | caught |  |
| `duplicate-user-400` | a duplicate user name answered 400 with the message instead of the original's 500 with the exception text | `port/Web/Controllers/AccountGenresStocks.cs` | a finding; seen: 3 finding(s): errors: 1 row(s) stored by webapi2 are not stored by aspnetcore after the same requests | caught |  |
| `errors-not-logged` | exceptions not written to the `Error` table (ApiControllerBase.LogError builds the row but never saves it) | `port/Web/Infrastructure/Core/Core.cs` | a finding; seen: 1 finding(s): errors: 4 row(s) stored by webapi2 are not stored by aspnetcore after the same requests | caught |  |
| `head-on-get` | HEAD answered for GET actions, as ASP.NET Core's GET endpoints often are (Web API 2 answers 405) | `port/WebApi/Pipeline.cs` | a finding; seen: 5 finding(s): HEAD /api/genres returns 200 on aspnetcore; webapi2 returns 405 | caught |  |
| `expires-zero` | `Expires: 0` instead of `-1` | `port/WebApi/Messages.cs` | no finding (predicted) | missed | both are invalid dates, which a client reads as "already expired"; the judge compares `Expires` as a relative date (#645) |
| `utc-now` | `DateTime.UtcNow` where the original writes `DateTime.Now` (a new customer's registration date) | `port/Web/Infrastructure/Extensions/EntitiesExtensions.cs` | a finding; seen: 1 finding(s): POST /api/customers/register: value of `RegistrationDate` differs | caught | Predicted missed, caught: the prediction was wrong. `DateTime.Now` has kind Local and Json.NET writes it with an offset (`+00:00`); `DateTime.UtcNow` has kind Utc and is written with `Z`. The judge keeps a timestamp's shape, so the zone suffix shows even when both clocks agree. |
