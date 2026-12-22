import { Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { Db } from '../core/db';
import { Req, Resp } from '../core/http';
import { CsrfExempt } from '../django/guards';
import { DjangoRequest } from '../django/decorators';
import { runOperation } from './ninja';
import * as accounts from './accounts';

/**
 * apps/accounts/api.py, mounted by api.add_router("/api", ...). Each method
 * returns the Resp the view built (its status included), written as is by
 * DjangoExpressAdapter.reply after the middleware response phase.
 */
@Controller('api')
@CsrfExempt()
export class AccountsController {
  constructor(private readonly db: Db) {}

  @Post('users')
  register(@DjangoRequest() req: Req): Promise<Resp> {
    return runOperation(this.db, 'none', req, (r) => accounts.register(this.db, r));
  }

  @Post('users/login')
  login(@DjangoRequest() req: Req): Promise<Resp> {
    return runOperation(this.db, 'none', req, (r) => accounts.login(this.db, r));
  }

  @Get('user')
  getUser(@DjangoRequest() req: Req): Promise<Resp> {
    return runOperation(this.db, 'token', req, (r) => accounts.getUser(this.db, r));
  }

  @Put('user')
  putUser(@DjangoRequest() req: Req): Promise<Resp> {
    return runOperation(this.db, 'token', req, (r) => accounts.putUser(this.db, r));
  }

  @Get('profiles/:username')
  getProfile(@DjangoRequest() req: Req, @Param('username') username: string): Promise<Resp> {
    return runOperation(this.db, 'token_pass', req, (r) => accounts.getProfile(this.db, r, { username }));
  }

  @Post('profiles/:username/follow')
  follow(@DjangoRequest() req: Req, @Param('username') username: string): Promise<Resp> {
    return runOperation(this.db, 'token', req, (r) => accounts.follow(this.db, r, { username }));
  }

  @Delete('profiles/:username/follow')
  unfollow(@DjangoRequest() req: Req, @Param('username') username: string): Promise<Resp> {
    return runOperation(this.db, 'token', req, (r) => accounts.unfollow(this.db, r, { username }));
  }
}
