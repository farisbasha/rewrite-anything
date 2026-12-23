# Mappings and their evidence

| Mapping | What it covers | Evidence |
|---|---|---|
| [setup.md](setup.md) | packages, config, contract, signing the database, migrations, TypeScript settings | [Upgrade guide, PostgreSQL](https://www.prisma.io/docs/guides/upgrade-prisma-orm/postgresql) (steps 1 to 6); [8.0.1 release notes](https://github.com/prisma/orm/releases/tag/v8.0.1); sample port [`port/`](../../../examples/api-prisma7-to-prisma8/port/) |
| [queries.md](queries.md) | each Prisma 7 call of the sample and its Prisma 8 chain | [Upgrade guide step 5.2](https://www.prisma.io/docs/guides/upgrade-prisma-orm/postgresql#52-rewrite-each-query); [Coming from Prisma ORM 7](https://www.prisma.io/docs/orm/coming-from-prisma-orm-7); [ORM client reference](https://www.prisma.io/docs/orm/reference/orm-client); sample [`src/index.ts`](../../../examples/api-prisma7-to-prisma8/port/src/index.ts) |
| [behaviour-to-keep.md](behaviour-to-keep.md) | argument checks and orders Prisma 7 did on its own | the original run with the corpus ([port log](../proof/PORT-LOG.md) entries 5 to 9) and the [proof config](../../../examples/api-prisma7-to-prisma8/prisma7-vs-prisma8.api.json) |
