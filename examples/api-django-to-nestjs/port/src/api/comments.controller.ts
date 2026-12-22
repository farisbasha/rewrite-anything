import { Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { Db } from '../core/db';
import { Req, Resp } from '../core/http';
import { CsrfExempt } from '../django/guards';
import { DjangoRequest } from '../django/decorators';
import { runOperation } from './ninja';
import * as comments from './comments';

/** apps/comments/api.py ("{comment_id}" is ninja's str converter; the int check is the view's). */
@Controller('api')
@CsrfExempt()
export class CommentsController {
  constructor(private readonly db: Db) {}

  @Get('articles/:slug/comments')
  listComments(@DjangoRequest() req: Req, @Param('slug') slug: string): Promise<Resp> {
    return runOperation(this.db, 'token_pass', req, (r) => comments.listComments(this.db, r, { slug }));
  }

  @Post('articles/:slug/comments')
  createComment(@DjangoRequest() req: Req, @Param('slug') slug: string): Promise<Resp> {
    return runOperation(this.db, 'token', req, (r) => comments.createComment(this.db, r, { slug }));
  }

  @Delete('articles/:slug/comments/:comment_id')
  deleteComment(
    @DjangoRequest() req: Req,
    @Param('slug') slug: string,
    @Param('comment_id') commentId: string,
  ): Promise<Resp> {
    return runOperation(this.db, 'token', req, (r) => comments.deleteComment(this.db, r, { slug, comment_id: commentId }));
  }
}
