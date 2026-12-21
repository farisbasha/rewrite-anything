# Proof

- Report: [proof-report.v0.json](../../../examples/api-aspnet-webapi2-to-aspnet-core/results/proof-report.v0.json)
  (schema v0; check it with `rwa report validate <file>`).
- Board: [report.html](../../../examples/api-aspnet-webapi2-to-aspnet-core/results/report.html).
- Agent file: `findings.json`, next to them.

They come from the hosted workflow "API proof (hosted)" from `main`, on a GitHub-hosted ubuntu runner: ledger run
[50702862428](https://github.com/farisbasha/rewrite-anything/actions/runs/50702862428). Its entry is
`aspnet-webapi2-to-aspnet-core/2026-12-21-50702862428` on the `proofs` branch (attested, judge and port commit
117a02b2).

Status: computed from the proof ledger, never written here. See
[the style guide](https://github.com/farisbasha/rewrite-anything/blob/main/docs/packs/STYLE.md).

## Result

**587 of 587 items pass** at the default thresholds, with 0 findings and no waiver. The items are:
- 537 requests: 109 from the corpus and 428 generated probes;
- 7 database tables: 4 users, 101 customers, 17 movies, 17 stock rows, 2 rentals, 4 logged errors and 7 genres on each
  side;
- 43 access-matrix rows.

Noise floor: 0 of 537 requests differ between two runs of the original. The branch run before the merge
([50695846513](https://github.com/farisbasha/rewrite-anything/actions/runs/50695846513), commit 43c0cfe5) gave the same numbers.

**The original is the Mono-hosted one** (xsp4 4.7.1 on Mono 6.12), not IIS. The answers that belong to that host
are listed in [mappings/original.md](../mappings/original.md) with the IIS answer next to each.

Earlier runs reported 587 of 587 without reading a table row (PREREG amendment 3, PORT-LOG entry 10). This run and
the defect run below read and compare the rows.

Planted defects: **15 of 16 caught** in hosted run
[50695849455](https://github.com/farisbasha/rewrite-anything/actions/runs/50695849455). `expires-zero` was predicted
missed and is missed. `utc-now` was predicted missed and is caught, so that prediction was wrong. Details are in
[DEFECTS.md](DEFECTS.md).

## Not covered

- The IIS host. The original runs on Mono 6.12 (xsp4) in the proof workflows. On IIS a few answers differ:
  - the content type of an empty answer;
  - the 404 page for a URL no route takes;
  - `X-AspNet-Version` and the session cookie on that page;
  - two exception texts.

  These were measured, not proven (`host.*` in `mappings/original.md`). A judge job on a Windows runner would need
  a workflow change.
- The AngularJS SPA, the MVC Home page, bundling, static files and Mono's handler-by-extension mappings.
- The image upload (`images/upload`, multipart): no request sends a file.
- `Expires: 0` against `-1`: the judge reads both as "expired" (#645), so the defect `expires-zero` is invisible.
- Headers outside the judge's default list (`Date`, `Server`, `Content-Length`, `Connection`, `X-AspNet-Version`,
  `X-Powered-By`).
- Load, latency, memory, start time and concurrent requests.
- Methods other than GET in the access matrix.
- Another database engine: SQL Server is on both sides.
- Another Web API 2 application. This one uses Basic auth in a message handler, Autofac and FluentValidation 5. An
  application with OWIN, OAuth bearer tokens or OData would test other rules.
