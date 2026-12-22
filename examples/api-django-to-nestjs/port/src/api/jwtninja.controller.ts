import { Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { Db } from '../core/db';
import { Req, Resp } from '../core/http';
import { CsrfExempt } from '../django/guards';
import { DjangoRequest, withSlash } from '../django/decorators';
import { runOperation } from './ninja';
import * as jwtninja from './jwtninja';

/** jwt_ninja/api.py, mounted by api.add_router("/auth", ...): its routes end with "/". */
@Controller('auth')
@CsrfExempt()
export class JwtNinjaController {
  constructor(private readonly db: Db) {}

  @Post(withSlash('login/'))
  login(@DjangoRequest() req: Req): Promise<Resp> {
    return runOperation(this.db, 'none', req, (r) => jwtninja.authLogin(this.db, r));
  }

  @Post(withSlash('refresh/'))
  refresh(@DjangoRequest() req: Req): Promise<Resp> {
    return runOperation(this.db, 'none', req, (r) => jwtninja.authRefresh(this.db, r));
  }

  @Get(withSlash('sessions/'))
  sessions(@DjangoRequest() req: Req): Promise<Resp> {
    return runOperation(this.db, 'jwt', req, (r) => jwtninja.authSessions(this.db, r));
  }

  @Delete(withSlash('sessions/:session_id/'))
  revokeSession(@DjangoRequest() req: Req, @Param('session_id') sessionId: string): Promise<Resp> {
    return runOperation(this.db, 'jwt', req, (r) => jwtninja.authRevokeSession(this.db, r, { session_id: sessionId }));
  }

  @Post(withSlash('logout/'))
  logout(@DjangoRequest() req: Req): Promise<Resp> {
    return runOperation(this.db, 'jwt', req, (r) => jwtninja.authLogout(this.db, r));
  }

  @Post(withSlash('logout/all/'))
  logoutAll(@DjangoRequest() req: Req): Promise<Resp> {
    return runOperation(this.db, 'jwt', req, (r) => jwtninja.authLogoutAll(this.db, r));
  }
}
