---
when: phase=port|fix, mode=api, area=validation
level: must
check: G16
evidence: examples/api-aspnet-webapi2-to-aspnet-core/port/Web/Infrastructure/Validators/FluentValidation56.cs
---
# Old FluentValidation messages on .NET 10

The original validates its view models with FluentValidation 5.6.2 inside `IValidatableObject.Validate`. The texts
reach clients through `ModelState` and the controllers' own lists. Evidence: the port's `FluentValidation56.cs` (texts
from 5.6.2 `Resources/Messages.resx`, the e-mail pattern from `Validators/EmailValidator.cs`, `SplitPascalCase` from
`Internal/Extensions.cs`), the validation requests of R4, R5 and R7 (`movies/23` among them) passing in run 50690113815, and
the defect `fluentvalidation-new-texts`.

| id | FluentValidation 5.6 | On .NET 10 | Why |
|---|---|---|---|
| validation.01 | `NotEmpty`: `'{PropertyName}' should not be empty.`; `NotNull`: `'{PropertyName}' must not be empty.`; `Length`: `… must be between {MinLength} and {MaxLength} characters. You entered {TotalLength} characters.` | Keep the 5.6 texts. Current FluentValidation says `must not be empty` for `NotEmpty`, so its default is wrong for this client. Either set every message with `WithMessage`, or write the few validators out with 5.6's semantics as the port does. | Defect `fluentvalidation-new-texts`. |
| validation.02 | `{PropertyName}` is the property name split before each capital letter (`ReleaseDate` → `Release Date`) | Same split, not the display name | `SplitPascalCase` in 5.6.2. |
| validation.03 | `CascadeMode.Continue`: every failing validator of a rule adds a failure, in chain order. `WithMessage` replaces the message of the last validator in the chain only. | Keep the order and the cascade | A port that stops at the first failure answers fewer messages. |
| validation.04 | `Length`, `Matches`, `EmailAddress`, comparisons and `InclusiveBetween` pass a `null` value; `NotEmpty` fails on null, white space and the type's default | Same | A `null` field gives one message, not three. |
| validation.05 | Results go into Web API's `ModelState` under `parameter.Property` (`movie.Title`) | `webapi.04` | Defect `modelstate-key-without-prefix`. |

Calibrated: FluentValidation 5.6.2.
