import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { createDb, Db } from './db';
import { databaseUrl } from './database-url';

// One Prisma ORM client for the process, in place of the DataSource TypeOrmModule.forRootAsync made.
@Injectable()
export class PrismaService implements OnModuleDestroy {
  readonly db: Db = createDb(databaseUrl());

  async onModuleDestroy() {
    await this.db.close();
  }
}
