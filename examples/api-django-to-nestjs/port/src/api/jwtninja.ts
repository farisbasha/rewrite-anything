import { isIP } from 'net';
import { Db, Queryable, dbToJson, dbToMicros, microsToDb, nowMicros } from '../core/db';
import { ApiError, NinjaValidationError } from '../core/errors';
import { jsonResp, Req, Resp } from '../core/http';
import {
  ACCESS_TOKEN_EXPIRE_SECONDS,
  authenticateTokenRefresh,
  checkPassword,
  createSession,
  generateJwt,
  getActiveUser,
  makePassword,
  REFRESH_TOKEN_EXPIRE_SECONDS,
  REFRESH_TOKEN_REUSE_GRACE_SECONDS,
  SessionData,
  tokenUrlsafe,
  USER_COLS,
} from '../core/auth';
import { isDict } from '../core/pyjson';
import { cpSlice } from '../core/text';
import { Collector, dictAttr, MISSING, MSG, strField } from '../core/validation';
import { apiResponse, readJsonBody } from './ninja';
import { pyJsonDumps } from '../core/pyjson';

/**
 * Routes of jwt_ninja.api (mounted under /auth). jwt_ninja's own APIError
 * handler is never registered with the NinjaAPI, so every APIError they raise
 * reaches Django as an unhandled exception (500 page).
 */

function getClientIp(req: Req): string | null {
  const xff = req.header('x-forwarded-for');
  if (xff) {
    const candidate = xff.split(',')[0].trim();
    if (isIP(candidate)) return candidate;
  }
  return isIP(req.remoteAddr) ? req.remoteAddr : null;
}

const userAgentOf = (req: Req) => cpSlice(req.header('user-agent') || '', 512);

async function rotateRefreshJti(db: Queryable, s: SessionData): Promise<string> {
  const jti = tokenUrlsafe();
  const rotated = microsToDb(nowMicros());
  const updated = microsToDb(nowMicros());
  await db.query(
    `UPDATE "jwt_ninja_session" SET "previous_refresh_jti" = $1, "refresh_jti" = $2, "rotated_at" = $3, "updated_at" = $4 WHERE "id" = $5`,
    [s.refresh_jti, jti, rotated, updated, s.id],
  );
  return jti;
}

async function issueTokenPair(db: Queryable, userId: number, s: SessionData): Promise<Resp> {
  const jti = await rotateRefreshJti(db, s);
  const now = Math.floor(Date.now() / 1000);
  const access = generateJwt({ type: 'access', exp: now + ACCESS_TOKEN_EXPIRE_SECONDS, user_id: userId, session_id: s.id });
  const refresh = generateJwt({ type: 'refresh', exp: now + REFRESH_TOKEN_EXPIRE_SECONDS, jti, user_id: userId, session_id: s.id });
  // django.http.JsonResponse: content type without charset.
  return jsonResp(200, pyJsonDumps({ access_token: access, refresh_token: refresh }), 'application/json');
}

/** Session.save() (all columns) after invalidate_session(). */
async function invalidateSession(db: Queryable, s: SessionData): Promise<void> {
  const now = microsToDb(nowMicros());
  const updated = microsToDb(nowMicros());
  await db.query(
    `UPDATE "jwt_ninja_session" SET "created_at" = $1, "updated_at" = $2, "expired_at" = $3, "ip_address" = $4, "user_agent" = $5, "location" = $6, "user_id" = $7, "data" = $8, "refresh_jti" = $9, "previous_refresh_jti" = $10, "rotated_at" = $11 WHERE "id" = $12`,
    [
      s.created_at,
      updated,
      now,
      s.ip_address,
      s.user_agent,
      s.location === null || s.location === undefined ? null : JSON.stringify(s.location),
      String(s.user_id),
      JSON.stringify(s.data ?? {}),
      s.refresh_jti,
      s.previous_refresh_jti,
      s.rotated_at,
      s.id,
    ],
  );
}

// POST /auth/login/
export async function authLogin(db: Db, req: Req): Promise<Resp> {
  const c = new Collector();
  const b = readJsonBody(req);
  let username: string | undefined;
  let password: string | undefined;
  if (!b.present) c.add(['body', 'payload'], MSG.required);
  else if (!isDict(b.value)) c.add(['body', 'payload'], MSG.modelType('LoginSchema'));
  else {
    username = strField(c, ['body', 'payload', 'username'], dictAttr(b.value, 'username'));
    password = strField(c, ['body', 'payload', 'password'], dictAttr(b.value, 'password'));
  }
  if (c.errors.length) throw new NinjaValidationError(c.errors);

  const user = (await db.query(`SELECT ${USER_COLS} FROM "accounts_user" WHERE "email" = $1 LIMIT 21`, [username])).rows[0];
  let ok = false;
  if (!user) await makePassword(password!);
  else ok = (await checkPassword(password!, user.password)) && user.is_active;
  if (!ok) throw new ApiError('invalid_credentials', 401);

  const session = await createSession(db, Number(user.id), getClientIp(req), userAgentOf(req));
  return issueTokenPair(db, Number(user.id), session);
}

// POST /auth/refresh/
export async function authRefresh(db: Db, req: Req): Promise<Resp> {
  const c = new Collector();
  const b = readJsonBody(req);
  let token: string | null = null;
  if (b.present && b.value !== null) {
    if (!isDict(b.value)) c.add(['body', 'payload'], MSG.modelType('RefreshTokenSchema'));
    else {
      const v = dictAttr(b.value, 'refresh_token');
      if (v !== MISSING && v !== null) {
        if (typeof v !== 'string') c.add(['body', 'payload', 'refresh_token'], MSG.str);
        else token = v;
      }
    }
  }
  if (c.errors.length) throw new NinjaValidationError(c.errors);
  if (!token) throw new ApiError('invalid_token', 401);

  const { payload, session } = await authenticateTokenRefresh(db, token);
  if (!session) throw new ApiError('session_not_found', 401);
  if (session.expired_at !== null && dbToMicros(session.expired_at) < nowMicros()) throw new ApiError('session_expired', 401);
  if (Number(session.user_id) !== payload.user_id) throw new ApiError('invalid_token', 401);
  const jti = payload.jti;
  let accepted: boolean;
  if (session.refresh_jti === null) accepted = jti === null;
  else if (jti === null) accepted = false;
  else if (jti === session.refresh_jti) accepted = true;
  else
    accepted =
      jti === session.previous_refresh_jti &&
      REFRESH_TOKEN_REUSE_GRACE_SECONDS > 0 &&
      session.rotated_at !== null &&
      nowMicros() - dbToMicros(session.rotated_at) <= BigInt(REFRESH_TOKEN_REUSE_GRACE_SECONDS) * 1000000n;
  if (!accepted) {
    await invalidateSession(db, session);
    throw new ApiError('token_reuse_detected', 401);
  }
  const user = await getActiveUser(db, payload.user_id);
  if (!user) throw new ApiError('invalid_user', 401);
  return issueTokenPair(db, Number(user.id), session);
}

const ACTIVE = `("expired_at" IS NULL OR "expired_at" > $2)`;

const BROWSERS: Array<[string, string]> = [
  ['Edg', 'Edge'],
  ['OPR/', 'Opera'],
  ['Opera', 'Opera'],
  ['SamsungBrowser', 'Samsung Internet'],
  ['Firefox/', 'Firefox'],
  ['FxiOS/', 'Firefox'],
  ['CriOS/', 'Chrome'],
  ['Chrome/', 'Chrome'],
  ['Safari/', 'Safari'],
];
const PLATFORMS: Array<[string, string]> = [
  ['Windows', 'Windows'],
  ['iPhone', 'iOS'],
  ['iPad', 'iPadOS'],
  ['Mac OS X', 'macOS'],
  ['Macintosh', 'macOS'],
  ['Android', 'Android'],
  ['CrOS', 'ChromeOS'],
  ['Linux', 'Linux'],
];

function summarizeUserAgent(ua: string | null): string | null {
  if (!ua) return null;
  const first = (t: Array<[string, string]>) => t.find(([n]) => ua.includes(n))?.[1] ?? null;
  const browser = first(BROWSERS);
  const platform = first(PLATFORMS);
  if (browser && platform) return `${browser} on ${platform}`;
  return browser || platform;
}

// GET /auth/sessions/
export async function authSessions(db: Db, req: Req): Promise<Resp> {
  const current = req.session as unknown as SessionData;
  const rows: SessionData[] = await db.rows(
    `SELECT "id", "created_at", "updated_at", host("ip_address") AS "ip_address", "user_agent", "location" FROM "jwt_ninja_session" WHERE ("user_id" = $1 AND ${ACTIVE})`,
    [String(req.user!.id), microsToDb(nowMicros())],
  );
  const loc = (l: unknown) => {
    if (l === null || l === undefined) return null;
    const o = l as Record<string, unknown>;
    const pick = (k: string) => (o[k] === undefined ? null : o[k]);
    return {
      city: pick('city'),
      region: pick('region'),
      country: pick('country'),
      country_code: pick('country_code'),
      latitude: pick('latitude'),
      longitude: pick('longitude'),
    };
  };
  return apiResponse(
    200,
    rows.map((s) => ({
      id: s.id,
      created_at: dbToJson(s.created_at),
      last_activity_at: dbToJson(s.updated_at),
      ip_address: s.ip_address,
      user_agent: s.user_agent || null,
      browser: summarizeUserAgent(s.user_agent),
      location: loc(s.location),
      is_current: s.id === current.id,
    })),
  );
}

// DELETE /auth/sessions/{session_id}/
export async function authRevokeSession(db: Db, req: Req, params: Record<string, string>): Promise<Resp> {
  const s: SessionData | undefined = await db.one(
    `SELECT "id", "user_id", "created_at", "updated_at", "expired_at", host("ip_address") AS "ip_address", "data", "previous_refresh_jti", "refresh_jti", "rotated_at", "location", "user_agent" FROM "jwt_ninja_session" WHERE ("user_id" = $1 AND ${ACTIVE} AND "id" = $3) LIMIT 21`,
    [String(req.user!.id), microsToDb(nowMicros()), params.session_id],
  );
  if (!s) throw new ApiError('session_not_found', 404);
  await invalidateSession(db, s);
  return new Resp(200, '');
}

// POST /auth/logout/
export async function authLogout(db: Db, req: Req): Promise<Resp> {
  await invalidateSession(db, req.session as unknown as SessionData);
  return new Resp(200, '');
}

// POST /auth/logout/all/
export async function authLogoutAll(db: Db, req: Req): Promise<Resp> {
  const now = microsToDb(nowMicros());
  await db.query(`UPDATE "jwt_ninja_session" SET "expired_at" = $2, "updated_at" = $2 WHERE ("user_id" = $1 AND ${ACTIVE})`, [
    String(req.user!.id),
    now,
  ]);
  return new Resp(200, '');
}
