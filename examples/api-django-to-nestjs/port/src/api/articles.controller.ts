import { Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { Db } from '../core/db';
import { Req, Resp } from '../core/http';
import { CsrfExempt } from '../django/guards';
import { DjangoRequest } from '../django/decorators';
import { runOperation } from './ninja';
import * as articles from './articles';

/**
 * apps/articles/api.py, in its definition order: "articles/feed" comes
 * before "articles/:slug" for Express exactly as it does for Django.
 */
@Controller('api')
@CsrfExempt()
export class ArticlesController {
  constructor(private readonly db: Db) {}

  @Post('articles/:slug/favorite')
  favorite(@DjangoRequest() req: Req, @Param('slug') slug: string): Promise<Resp> {
    return runOperation(this.db, 'token', req, (r) => articles.favorite(this.db, r, { slug }));
  }

  @Delete('articles/:slug/favorite')
  unfavorite(@DjangoRequest() req: Req, @Param('slug') slug: string): Promise<Resp> {
    return runOperation(this.db, 'token', req, (r) => articles.unfavorite(this.db, r, { slug }));
  }

  @Get('articles/feed')
  feed(@DjangoRequest() req: Req): Promise<Resp> {
    return runOperation(this.db, 'token', req, (r) => articles.feed(this.db, r));
  }

  @Get('articles')
  listArticles(@DjangoRequest() req: Req): Promise<Resp> {
    return runOperation(this.db, 'none', req, (r) => articles.listArticles(this.db, r));
  }

  @Post('articles')
  createArticle(@DjangoRequest() req: Req): Promise<Resp> {
    return runOperation(this.db, 'token', req, (r) => articles.createArticle(this.db, r));
  }

  @Get('articles/:slug')
  retrieveArticle(@DjangoRequest() req: Req, @Param('slug') slug: string): Promise<Resp> {
    return runOperation(this.db, 'token_pass', req, (r) => articles.retrieveArticle(this.db, r, { slug }));
  }

  @Delete('articles/:slug')
  destroyArticle(@DjangoRequest() req: Req, @Param('slug') slug: string): Promise<Resp> {
    return runOperation(this.db, 'token', req, (r) => articles.destroyArticle(this.db, r, { slug }));
  }

  @Put('articles/:slug')
  updateArticle(@DjangoRequest() req: Req, @Param('slug') slug: string): Promise<Resp> {
    return runOperation(this.db, 'token', req, (r) => articles.updateArticle(this.db, r, { slug }));
  }

  @Get('tags')
  listTags(@DjangoRequest() req: Req): Promise<Resp> {
    return runOperation(this.db, 'none', req, () => articles.listTags(this.db));
  }
}
