import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { IncomingMessage, ServerResponse } from 'http';
import { AppModule } from './app/app.module';
import { Dispatcher } from './app/dispatch';
import { Db } from './core/db';
import { migrate } from './core/schema';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
    logger: ['error', 'warn'],
  });
  app.disable('x-powered-by');
  app.disable('etag');

  const db = app.get(Db);
  await migrate(db);

  const dispatcher = app.get(Dispatcher);
  // Every request goes through the Django-compatible pipeline; the raw
  // request stream is read there, so no body parser runs before it.
  app.use((req: IncomingMessage, res: ServerResponse) => {
    dispatcher.handle(req, res).catch((err) => {
      console.error(err);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.end();
      }
    });
  });

  const port = parseInt(process.env.PORT || '18362', 10);
  await app.listen(port, '0.0.0.0');
}

bootstrap().catch((err) => {
  console.error(err);
  process.exit(1);
});
