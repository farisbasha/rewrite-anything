# nestjs-boilerplate on Prisma ORM 8

The relational variant of [brocoders/nestjs-boilerplate](https://github.com/brocoders/nestjs-boilerplate) at
9620f159eefe38f47747d02ab162852367c5472c (MIT, `LICENSE-original`), with TypeORM 0.3 replaced by Prisma ORM 8.0.1 on
PostgreSQL. Only the persistence changed; controllers, services, DTOs and the document (Mongoose) variant are the
original's code.

- `src/prisma/contract.prisma`: the tables the TypeORM entities described, with TypeORM's constraint and index names.
  `contract.json` and `contract.d.ts` are its output (`npm run contract:emit`).
- `migrations/app/`: one planned migration that creates the same schema TypeORM's migration created, columns in the
  same order (`npm run migration:run`).
- `src/*/infrastructure/persistence/relational/`: the entities are plain classes and the three repositories (users,
  sessions, files) call Prisma ORM; each keeps the TypeORM behaviour the application answered with (soft-delete
  filters, eager relations, `__entity`, `save()` answers, paging in two queries).
- `src/database/seeds/relational/`: the seeds on Prisma ORM.

The proof that it answers and stores the same is in `examples/api-typeorm-to-prisma` (`rig/Dockerfile.new` builds this
folder); what was learned porting it is in `packs/typeorm-to-prisma/proof/PORT-LOG.md`.
