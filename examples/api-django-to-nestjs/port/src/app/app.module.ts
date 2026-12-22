import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { Db } from '../core/db';
import { AccountsController } from '../api/accounts.controller';
import { ArticlesController } from '../api/articles.controller';
import { CommentsController } from '../api/comments.controller';
import { JwtNinjaController } from '../api/jwtninja.controller';
import { DjangoExceptionFilter } from '../django/exception.filter';
import { CsrfViewGuard, UrlResolverGuard } from '../django/guards';
import { DjangoHandler } from '../django/handler';
import { UrlConf } from '../django/urlconf';
import { SiteController } from './site.controller';

/** config/urls.py order: admin/, then NinjaAPI.urls (openapi.json, docs, the routers, the root). */
const CONTROLLERS = [SiteController, AccountsController, ArticlesController, CommentsController, JwtNinjaController];

@Module({
  controllers: CONTROLLERS,
  providers: [
    { provide: Db, useFactory: () => new Db(process.env.DATABASE_URL || '') },
    { provide: UrlConf, useFactory: () => new UrlConf(CONTROLLERS) },
    DjangoHandler,
    // Resolver first (ninja's 405), then CsrfViewMiddleware.process_view, as Django calls them.
    { provide: APP_GUARD, useClass: UrlResolverGuard },
    { provide: APP_GUARD, useClass: CsrfViewGuard },
    { provide: APP_FILTER, useClass: DjangoExceptionFilter },
  ],
})
export class AppModule implements NestModule {
  constructor(private readonly handler: DjangoHandler) {}

  configure(consumer: MiddlewareConsumer) {
    // forRoutes("/") mounts with Express use("/"): it runs for every request
    // with req.url untouched ("*" would mount on "/{*path}", hide the path
    // from the middleware and skip paths whose params fail to decode).
    consumer
      .apply(this.handler.wsgiRequest(), ...this.handler.middleware.map((_mw, i) => this.handler.requestPhase(i)))
      .forRoutes('/');
  }
}
