# Mappings and their evidence

Every mapping in this pack points at evidence: the sample port, its proof runs, its port log or an upstream source.
The sample: [brocoders/nestjs-boilerplate](https://github.com/brocoders/nestjs-boilerplate) at 9620f159 (relational
variant, NestJS 11, TypeORM 0.3.28, PostgreSQL, MIT) ported to Prisma ORM 8.0.1 in
[examples/api-typeorm-to-prisma](../../../examples/api-typeorm-to-prisma), with its [port log](../proof/PORT-LOG.md).

| Mapping | What it covers | Evidence |
|---|---|---|
| [schema.md](schema.md) | Entities and TypeORM's migration to a contract and a planned migration: names, uuid default, timestamps, column order, foreign-key actions | [contract.prisma](../../../examples/api-typeorm-to-prisma/port/src/prisma/contract.prisma), [migration.ts](../../../examples/api-typeorm-to-prisma/port/migrations/app/20261223T2159_init/migration.ts), [PORT-LOG entries 6 and 7](../proof/PORT-LOG.md) |
| [reads.md](reads.md) | Eager relations, soft-delete filters, `@AfterLoad`, paging in two queries, `skip`/`take`, filters and sorts | [user.repository.ts](../../../examples/api-typeorm-to-prisma/port/src/users/infrastructure/persistence/relational/repositories/user.repository.ts), [user-row.ts](../../../examples/api-typeorm-to-prisma/port/src/users/infrastructure/persistence/relational/entities/user-row.ts), [PORT-LOG entries 10, 11, 13 and 14](../proof/PORT-LOG.md) |
| [writes.md](writes.md) | `save()` answers, null-filling, skipped no-op updates, `updatedAt`, `softDelete()`, `update()` | [user.repository.ts](../../../examples/api-typeorm-to-prisma/port/src/users/infrastructure/persistence/relational/repositories/user.repository.ts), [session.repository.ts](../../../examples/api-typeorm-to-prisma/port/src/session/infrastructure/persistence/relational/repositories/session.repository.ts), [PORT-LOG entry 12](../proof/PORT-LOG.md) |
| [setup.md](setup.md) | Packages, CommonJS, the Nest module, the connection URL, scripts, the migrations folder | [package.json](../../../examples/api-typeorm-to-prisma/port/package.json), [prisma.module.ts](../../../examples/api-typeorm-to-prisma/port/src/prisma/prisma.module.ts), [PORT-LOG entries 8 and 9](../proof/PORT-LOG.md) |
