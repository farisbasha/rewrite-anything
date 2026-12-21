import { Module } from '@nestjs/common';
import { Db } from '../core/db';
import { Dispatcher } from './dispatch';


@Module({
  providers: [
    {
      provide: Db,
      useFactory: () => new Db(process.env.DATABASE_URL || ''),
    },
    {
      provide: Dispatcher,
      useFactory: (db: Db) => new Dispatcher(db),
      inject: [Db],
    },
  ],
})
export class AppModule {}
