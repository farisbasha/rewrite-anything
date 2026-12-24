import { instanceToPlain } from 'class-transformer';

// Under TypeORM this class extended BaseEntity and set `__entity` in an @AfterLoad hook, so every row TypeORM read from
// the database carried its class name and objects the application built did not. Prisma ORM has no load hook: the
// repositories call setEntityName() on each row they read (see utils/prisma-hydrate.ts), and objects built by the
// mappers stay without it, as before.
export class EntityRelationalHelper {
  __entity?: string;

  setEntityName() {
    this.__entity = this.constructor.name;
  }

  toJSON() {
    return instanceToPlain(this);
  }
}
