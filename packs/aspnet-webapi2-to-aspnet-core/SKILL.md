---
name: rewrite-anything-aspnet-webapi2-to-aspnet-core
description: Port an ASP.NET Web API 2 backend to ASP.NET Core one endpoint at a time and check each response against the original. Use when asked to rewrite, migrate or port an ASP.NET Web API 2 service (or some of its endpoints) to ASP.NET Core.
---

# ASP.NET Web API 2 to ASP.NET Core

You port a running ASP.NET Web API 2 service (.NET Framework) to ASP.NET Core. The original keeps running as the
reference; `rwa prove api` replays one request corpus against both and compares status, headers, body, database rows
and the permission matrix. An endpoint is done when the same requests return the same answers from both services,
the rows each side stored are the same, and the access matrix shows no new open door.

Status: experimental until a hosted CI run of the proof is on the ledger (see `proof/README.md`). The
pre-registration is in `proof/PREREG.md`; the rules of this pack follow from its port log. The original of the proof
runs on Mono 6.12 (xsp4) because the proof workflows run Linux containers; what that host answers differently from
IIS is measured there.

## Guardrails

- Do not change the original service. It is the reference.
- Commit `proof/PREREG.md` before any port file.
- Keep the original's JSON contract: Json.NET with its settings (`AddNewtonsoftJson`), not System.Text.Json's defaults.
- Keep Web API's pipeline order: message handlers before routing, then action selection (404, 405), then filters,
  model binding, validation and the action.
- Take every message text from the source of the version the original pins (Web API, FluentValidation), never from
  a captured answer.

## Method

1. **Inventory.** `WebApiConfig.Register` (message handlers, formatters, `MapHttpAttributeRoutes`, conventional
   routes), every `ApiController` with its `[RoutePrefix]`, `[Route]` and `[Authorize]`, the view models and their
   validators, the DI container's registrations, the EF6 context and its configurations.
2. **Run the original once** from its pinned commit with its own database and seed; keep the exchanges.
3. **Scaffold the ASP.NET Core service**: the controllers with the same attribute routes, the handler as middleware,
   the formatters, the error bodies, the EF Core context over the same schema, the Dockerfile.
4. **Port one controller** in the original's order of checks.
5. **Compare.** `npx rewrite-anything prove api --config <config>`.
6. **Report.** Keep the report, the board, the port log and the defect table with the port.

## Rules in this pack

Ids are short; the full id is `aspnet-webapi2-to-aspnet-core/<id>`. Cite them in your mapping rows. Every file below starts with front matter
(`when`, `level`, `check`, `evidence`) and every rule has an id; see `docs/rules/STYLE.md`.

| File | Phases | Areas | Rule ids |
|---|---|---|---|
| [checklists/done-when.md](checklists/done-when.md) | prove, signoff | all | `done-when.*` (3) |
| [checklists/per-unit.md](checklists/per-unit.md) | port, fix | all | `per-unit.*` (4) |
| [checklists/pre-port.md](checklists/pre-port.md) | plan, scaffold | all | `pre-port.*` (3) |
| [mappings/concepts.md](mappings/concepts.md) | port, fix | all | `routing.*` (1) |
