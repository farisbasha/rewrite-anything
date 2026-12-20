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

## Log

## Turned into rules

## Not turned into rules
