# Port log: aspnet-webapi2-to-aspnet-core

Written while porting. Each time the original surprised me, the pack was silent or wrong, or a proof run found a
difference, one entry. Entries that will happen again become rules (card `harness/contrib/pack/3-port.md`).

## What I read

- `docs/api-proofs.md`, `harness/contrib/pack-api.md`, `packs/spring-to-ktor` (the newest API pack),
  `examples/api-spring-to-ktor` and `examples/api-symfony-to-laravel` (rig with a proxy and a frozen clock).
- HomeCinema at the pin: `App_Start/WebApiConfig.cs`, every controller, `Infrastructure/MessageHandlers`,
  `Infrastructure/Core`, the validators, the view models, `HomeCinema.Data` (context, configurations, migrations seed).
- ASP.NET Web API 5.2.2 sources (AspNetWebStack tag v3.2.2): `HttpControllerHandler.cs`, `SRResources.resx`;
  FluentValidation 5.6.2: `Resources/Messages.resx`, `Validators/EmailValidator.cs`, `Internal/Extensions.cs`.

## Before the port: where the original runs

Every build and run in this file is a hosted GitHub run named by its id. Nothing was built or run on a maintainer's
machine.

- **IIS.** The original builds and answers on a Windows Server 2022 runner (IIS Express, SQL Server LocalDB). The
  build needs the `Microsoft.NETFramework.ReferenceAssemblies.net45` package, because the runner has no 4.5
  reference assemblies (MSB3644). LocalDB once refused to create its automatic instance and needed a retry. Two runs
  of the 109 requests differ in 8, all from the clock and the seed GUIDs (runs 50424980126, 50664511722).
- **Mono.** The original builds under Mono 6.12 with msbuild and is served by xsp4 4.7.1 (`rig/Dockerfile.old`). Three
  things were needed, none of them a change to the original:
  - Debian 10's packages now come from archive.debian.org;
  - symlinks for HintPaths written with another letter case (`rig/old/fix-case.sh`), whose absence gave a 500
    "System.Web.Helpers missing";
  - the web targets from the `MSBuild.Microsoft.VisualStudio.Web.targets` package.
- **A/A.** The first A/A run gave 580 of 587: seven database reads failed in the rig's own query helper, not in the
  original (run 50655099499). After the helper was rewritten (`rig/sqlq.py`, now `rig/mssql.py`, `FOR JSON PATH`), the next run gave
  587 of 587 with noise floor 0 of 537 (run 50659649676), though without any table rows: see entry 10.
- **Mono against IIS.** 32 of the 109 requests differ. Apart from the clock and the GUIDs, all differences come from
  the host. They are listed in PREREG.md and in `mappings/original.md` (`host.*`). The Mono host is the reference;
  the port keeps its answers in one file, `port/MonoHost.cs`.

## Log

1. **The first build failed** (run 50676859389): `ConfigureKestrel` was not found. With `ImplicitUsings` off,
   `Microsoft.AspNetCore.Hosting` has to be imported. Rule `build.04`.
2. **The new side never became ready** (run 50677283497): "Globalization Invariant Mode is not supported".
   `Microsoft.Data.SqlClient` needs ICU, so `InvariantGlobalization` was taken out of the project. Rule `build.03`.
3. **The new side never became ready** (runs 50678325504, 50679498820): SqlClient "Execution Timeout Expired"
   (Win32 error 258) under the frozen clock.
   - Hypothesis 1: MARS. Turning it off changed nothing, so the change was reverted.
   - Hypothesis 2: the clock. A probe run (50680860033) measured a 200 ms timed wait in .NET under libfaketime:
     it returned in 0 ms. libfaketime 0.9.10 switches on its forced monotonic fix for
     `pthread_cond_timedwait` by itself on glibc 2.30 and newer (`src/libfaketime.c` 3573-3623). The .NET image has
     glibc 2.39; the Mono image has 2.28, where the fix stays off. With `FAKETIME_FORCE_MONOTONIC_FIX=0` the wait took
     200 ms and the clock stayed frozen.
   - What was done: the switch went into the rig's clock (`rig/rig.sh`, both sides). Not a rule: a property of this
     rig, recorded as PREREG amendment 2.
4. **A first fix lived in the port**, a re-exec of the process with the switch set. It was moved to the rig, because
   the port must be what a person porting the application would write. Not a rule.
5. **The new side still did not become ready** (runs 50682007251 to 50685023900): its start-up threw while the
   endpoints were built. Temporary diagnostics (removed before the proof) showed the route table.
6. **`/api/genres` answered 404** (run 50686023053): the conventional route had no endpoints. Its constraint, which
   keeps MVC's own routing away from those actions, also returned false when MVC checked it without a request while
   building the endpoints (`DefaultRoutePatternTransformer.cs:206`). The constraint now passes when there is no
   request. Rule `webapi.01`.
7. **`/api/genres` answered 500**: MVC's model validation walked the `HttpRequestMessage` parameter and read
   `Request.Form`. MVC's validators were cleared, because the original's validation is Web API's
   (`DefaultBodyModelValidator`), which the port does itself. Rule `webapi.04`.
8. **First judged run: 154 of 159, 5 medium findings** (run 50687217059, fast loop, no probes).
   - `movies/01-latest`, `movies/11-extended-latest` and (by its fix) `negotiation/02-browser`: two movies with the
     same release date in the other order. EF6 writes a constant `Take(6)` as the literal `TOP (6)`; EF Core sends
     `TOP(@p)`, and SQL Server's plan ordered the tie differently. The count is now an `EF.Constant` inside the
     expression tree. A first attempt called `EF.Constant` outside a query, which throws: 9 high findings, `latest`
     answered 500 (run 50688061715). Built by hand in the tree, it worked. Rule `data.01`.
   - `movies/25-add` and `movies/32-extended-add`: the answer's `Genre` was `null` on the original and `"Sci-fi"` on
     the port. EF Core injected its lazy loader into the Movie the code created with `new` when it was added; EF6's
     non-proxy entity never loads. Renaming the loader member did not help (run 50688767456, 157 of 159). Keeping
     the loader in a field of type `object`, which EF Core does not inject into, did. Rule `data.02`.
9. **159 of 159** in the fast loop (run 50689461200), then **587 of 587 with probes, 537 requests, no waiver** (run
   50690113815). Rules `webapi.02`, `webapi.03`, `webapi.05` to `webapi.09`, `auth.01`
   to `auth.04`, `validation.01` to `validation.05`, `data.03` to `data.06`, `build.01`, `build.02`.

10. **The first planted-defect run missed `errors-not-logged`** (run 50691379482) and its report showed why: every
    `db:*` item had 0 rows on both sides, `genres` included, which the seed fills. The rig's query helper skipped two
    header lines and answered `[]` for output it could not read. Three runs to fix it, one change each:
    - 50693953105: `-h -1` to drop the header; sqlcmd refuses it with `-y 0` ("mutually exclusive"), and the helper now
      fails loudly instead of answering `[]`, so all seven reads failed.
    - 50694638086: skip a header only when a line of dashes is there. The new log showed that `sqlcmd -y 0` prints the
      JSON from the first line: no header at all.
    - 50695314172: the value read as printed. **159 of 159 with the tables compared**: 4 users, 101 customers, 17
      movies, 17 stock rows, 2 rentals, 4 error messages, 7 genres on each side, the port unchanged.
    The earlier "587 of 587" results (A/A 50659649676, port 50690113815, 50690938258) compared no rows; PREREG
    amendment 3. Not a rule for ports; for proofs: a database read that returns nothing must be checked once by hand.
11. **The planted `modelstate-key-without-prefix` missed in the same run.** The patch removed the prefix in
    `ConcatenateKeys`, which only names Json.NET read errors. The validation keys (`movie.Title`) come from
    `CreatePropertyModelName`, and the only requests with a Json.NET error are probes, which that run left out. The
    patch now changes `CreatePropertyModelName`, the defect PREREG describes.

## Turned into rules

- `build.04`: from entry 1
- `build.03`: from entry 2
- `webapi.01`: from entry 6
- `webapi.04`: from entry 7
- `data.01`, `data.02`: from entry 8
- `webapi.02`, `webapi.03`, `webapi.05` to `webapi.09`, `auth.01` to `auth.04`, `validation.01` to `validation.05`,
  `data.03` to `data.06`, `build.01`, `build.02`: from entry 9 (what made the judged run match)
- `keep.01` to `keep.10`, `host.01` to `host.05` (`mappings/original.md`): from "Before the port"

## Not turned into rules

- Entries 3 and 4: the frozen clock is the rig's, not something a port meets in production.
- Entry 5: a step of the debugging, no behaviour of its own.
- Entries 10 and 11: the proof rig and the planted-defect table, not the port.
