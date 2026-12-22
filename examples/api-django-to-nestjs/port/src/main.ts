import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app/app.module';
import { Db } from './core/db';
import { migrate } from './core/schema';
import { DjangoExpressAdapter } from './django/handler';

// The express package (a dependency of @nestjs/platform-express) ships no types.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const express: () => { set(name: string, value: unknown): void; disable(name: string): void } = require('express');

async function bootstrap() {
  // Router settings are read when the router is created, which happens in the
  // adapter's constructor: set them on the instance first. Django's resolver
  // is case sensitive and "api/tags" does not match "api/tags/".
  const instance = express();
  instance.set('case sensitive routing', true);
  instance.set('strict routing', true);
  instance.disable('x-powered-by');
  instance.disable('etag');

  const app = await NestFactory.create<NestExpressApplication>(AppModule, new DjangoExpressAdapter(instance as any), {
    // The body is read raw by the WSGI middleware.
    bodyParser: false,
    logger: ['error', 'warn'],
  });

  const db = app.get(Db);
  await migrate(db);

  const port = parseInt(process.env.PORT || '18362', 10);
  await app.listen(port, '0.0.0.0');
}

bootstrap().catch((err) => {
  console.error(err);
  process.exit(1);
});
