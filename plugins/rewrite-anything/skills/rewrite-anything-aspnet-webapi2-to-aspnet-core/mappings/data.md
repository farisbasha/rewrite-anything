---
when: phase=scaffold|port|fix, mode=api, area=data
level: must
check: G16
evidence: examples/api-aspnet-webapi2-to-aspnet-core/port/Data/Ef6Compat.cs
---
# Entity Framework 6 to Entity Framework Core

Behaviour of EF 6.1.3 that the original's answers depend on and that EF Core 10 does not have. Evidence: the port's
`Data/Ef6Compat.cs` and `Entities/Entities.cs`, each citing the EF6 source (github.com/dotnet/ef6, tag 6.1.3); the
hosted runs named in each row.

| id | EF6 | EF Core | Why |
|---|---|---|---|
| data.01 | `Take(n)` with a constant `n` is written as the literal `TOP (n)` | Put the count into the expression tree as `EF.Constant(n)` (built by hand: a direct `EF.Constant` call outside a query throws), so EF Core inlines it | EF Core sends `TOP(@p)`. SQL Server then picked another plan, and two movies with the same release date came back in the other order (run 50688767456, PORT-LOG entry 8). |
| data.02 | An entity created with `new` is not a proxy and never lazy-loads | Lazy loading through `ILazyLoader`, kept in a field of type `object`. EF Core injects a loader into every entity it starts tracking when the type has an `ILazyLoader` member, `Add` included. | An added Movie loaded its Genre and answered `"Genre":"Sci-fi"` where EF6 answers `null` (run 50688061715, PORT-LOG entry 9). |
| data.03 | `SaveChanges` validates every added or modified entity first. A non-nullable column means "not null" (empty strings pass), and `MaxLength` applies. A failure throws `DbEntityValidationException` "Validation failed for one or more entities…". | Run that validation before `SaveChanges` | The controllers answer 500 with this text, and log it in the `Error` table. |
| data.04 | A store error is a `DbUpdateException` whose inner exception is EF6's `UpdateException` "An error occurred while updating the entries. See the inner exception for details." | Wrap EF Core's `DbUpdateException` so `InnerException.Message` is EF6's text | The controllers answer 400 with `ex.InnerException.Message`; EF Core's inner exception is the `SqlException`. |
| data.05 | A negative constant `Skip` or `Take` throws `ArgumentException` "Count must have a non-negative value." or "Limit must have a non-negative value." (Skip checked first) | Check before the query | EF Core sends the negative value to SQL Server, which fails with another text (`movies/08`, page -1). |
| data.06 | The migration seed (`Configuration.Seed`) builds the database | Keep EF6's table and column names in `OnModelCreating` (`HomeCinemaContext.cs`). Read the seeded copy; do not migrate. | The judge reads seven tables from each side's database. |

Calibrated: EF 6.1.3, EF Core 10.0.16, SQL Server 2022 CU27.
