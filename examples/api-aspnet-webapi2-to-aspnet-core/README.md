# Example: HomeCinema, ASP.NET Web API 2 (.NET Framework) to ASP.NET Core 10

A C# port (ASP.NET Core 10, Entity Framework Core 10, Json.NET) of the Web API 2 backend of
[chsakell/spa-webapi-angularjs](https://github.com/chsakell/spa-webapi-angularjs) at commit `eab08c8c`. It is proven by
`rwa prove api` **in this repository's CI on a GitHub-hosted ubuntu runner**, against the original built from its
pinned commit.

**Where the original runs.** The original is a .NET Framework 4.5 application, and the proof workflows run Linux
containers. So the original is built with Mono's msbuild and served by **xsp4 4.7.1 on Mono 6.12.0.182**, with the
same NuGet assemblies (Web API 5.2.2, EF 6.1.3, Json.NET 6, Autofac, AutoMapper, FluentValidation 5.6.2). The
original also ran on a Windows runner under IIS Express. A few answers differ between the two hosts:
- the default content type of an empty answer;
- the 404 page for a URL no route takes;
- two exception texts.

The port matches the **Mono-hosted** original and keeps those answers in one file, `port/MonoHost.cs`.
[packs/aspnet-webapi2-to-aspnet-core/mappings/original.md](../../packs/aspnet-webapi2-to-aspnet-core/mappings/original.md)
lists them, with the IIS answer next to each. A judge job on Windows would need a workflow change; see
[PREREG.md](../../packs/aspnet-webapi2-to-aspnet-core/proof/PREREG.md), "Where the original runs".

| old | new | items passing | findings (high / medium / low) | noise floor |
|---|---|---|---|---|
| Web API 5.2.2 + EF 6.1.3 + Json.NET 6 on Mono 6.12 (xsp4), SQL Server 2022 | ASP.NET Core 10 + EF Core 10.0.16 + Json.NET 13, same schema and SQL Server | 587 of 587 (verdict `pass`) | 0 / 0 / 0, no waiver | 0 of 537 requests differ between two runs of the original |

The ledger run is [50702862428](https://github.com/farisbasha/rewrite-anything/actions/runs/50702862428), from `main`
(commit 117a02b2, entry `aspnet-webapi2-to-aspnet-core/2026-12-21-50702862428` on the `proofs` branch, attested). The
branch run before the merge ([50695846513](https://github.com/farisbasha/rewrite-anything/actions/runs/50695846513))
gave the same numbers. The ledger run covered 109 requests and 428 generated probes per side (537), 7 database tables and 43
access-matrix rows. The tables hold 4 users, 101 customers, 17 movies, 17 stock rows, 2 rentals, 4 logged errors and
7 genres on each side. Results:
- the report: [results/proof-report.v0.json](results/proof-report.v0.json);
- the board: [results/report.html](results/report.html);
- the agent file: `results/findings.json`;
- the planted defects: `results/mutants.json`.

Pre-registration, port log and defect table:
[packs/aspnet-webapi2-to-aspnet-core/proof](../../packs/aspnet-webapi2-to-aspnet-core/proof).

## What is compared

- 109 hand-written requests (`homecinema.api.json`, generated from the PREREG groups R1 to R12): public reads, content
  negotiation, the Basic handler and `[Authorize]`, account, movies (both controller variants), stocks, customers,
  rentals, routing and errors.
- The generated probes.
- Seven logical tables read from each side's database copy: users with roles, customers, movies, stocks, rentals,
  the `Error` table the controllers write on every exception, and genres.
- An access matrix by anonymous, the seeded admin and a second user.

Every header a client acts on is compared (the judge's default list since #502), plus content-type parameters and
cookies.

## How the port was made

The controllers, view models, validators, repositories and services keep the original's names and order of checks.
Underneath, ASP.NET Core MVC does not answer for them: a small Web API 5.2.2 layer (`port/WebApi/`, each part citing
the AspNetWebStack file it follows) does. The rules are in
[packs/aspnet-webapi2-to-aspnet-core/mappings](../../packs/aspnet-webapi2-to-aspnet-core/mappings).
- **Routes.** Attribute routes first, then `api/{controller}/{id}`.
- **Action selection.** It gives Web API's 404 and 405 texts, and 405 for HEAD.
- **Message handler.** It runs where Web API runs message handlers, so bad credentials on a public action are a 401,
  as in the original.
- **Body binding.** Through the formatters, with 415 and Json.NET's errors in `ModelState`.
- **Content negotiation and output.** `DefaultContentNegotiator` over Json.NET and `DataContractSerializer` XML;
  `HttpError` bodies; WebHost's three cache headers.
- **EF6 behaviour EF Core lacks** (`port/Data/Ef6Compat.cs`):
  - validation on save;
  - the `DbUpdateException` text;
  - the negative `Skip`/`Take` errors;
  - a literal `TOP (6)` (with a parameter, SQL Server ordered two movies with the same date the other way);
  - no lazy loading of an entity created with `new`.
- **FluentValidation 5.6.2's texts and cascade**, written out (`port/Web/Infrastructure/Validators/`).

The first judged run gave 154 of 159; the five findings and their fixes are PORT-LOG entry 8.

## Planted defects

The scored run is hosted run [50695849455](https://github.com/farisbasha/rewrite-anything/actions/runs/50695849455)
(workflow "API seeded defects (hosted)", `--no-probes --noise-runs 0` per defect). It runs the unmodified port first
(no finding), then one planted defect at a time from [rig/mutants.json](rig/mutants.json). **15 of 16 were caught.**
- `expires-zero` is missed, as predicted: the judge reads `Expires: 0` and `-1` alike, both meaning "expired" (#645).
- `utc-now` was predicted missed and is caught. Json.NET writes a Local `DateTime` with `+00:00` and a Utc one with
  `Z`, and the judge keeps a timestamp's shape.

The table with reasons is
[packs/aspnet-webapi2-to-aspnet-core/proof/DEFECTS.md](../../packs/aspnet-webapi2-to-aspnet-core/proof/DEFECTS.md).
It also covers the earlier run, in which the rig read no table rows (PREREG amendment 3).

## Reproduce it

In CI:
- the proof: Actions, "API proof (hosted)", `pair` = `api-aspnet-webapi2-to-aspnet-core`;
- the planted defects: "API seeded defects (hosted)", same `pair`.

Locally you need Docker, Node 20 or newer, git, curl and bash 4 (see [docs/api-proofs.md](../../docs/api-proofs.md)):

```bash
npm ci && npm run build
scripts/api-proof/run.sh examples/api-aspnet-webapi2-to-aspnet-core out
node scripts/api-proof/mutants.mjs examples/api-aspnet-webapi2-to-aspnet-core
```

Rig details:
- Containers are named `rwa-wa-*`; the host ports are 18421 (original) and 18422 (port).
- One SQL Server 2022 container holds a database per side, restored from one snapshot of the original's own seed.
- An nginx proxy sends `Host: homecinema.test` to both sides.
- Both sides run under libfaketime frozen at `2026-06-01 12:00:00`, with `FAKETIME_FORCE_MONOTONIC_FIX=0` (PREREG
  amendment 2).
- The original image builds with Mono's msbuild (`rig/Dockerfile.old`, `rig/old/`); the port image with the .NET 10
  SDK (`rig/Dockerfile.new`).

## Limits and licences

- The API only: the AngularJS SPA, the MVC Home page, static files and the image upload are outside the proof.
- One database engine (SQL Server) on both sides.
- The access matrix ran `GET` only.
- No load, latency or concurrency.
- The reference is the Mono host, not IIS.

Nothing here says ASP.NET Core is better or worse than Web API 2. The port is MIT licensed like the original
(`port/LICENSE-original`, copyright Christos Sakellarios). The Mono error-page fragments in `port/MonoHost/` are copied
from Mono (MIT, see `port/MonoHost/README.md`). The Web API, EF6 and FluentValidation behaviours are written anew from
their Apache-2.0 sources, which each file cites.
