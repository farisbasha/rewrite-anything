import { createHmac, pbkdf2, randomBytes, randomInt, timingSafeEqual } from 'crypto';
import * as jwt from 'jsonwebtoken';
import { Db, Queryable, dbToMicros, microsToDb, nowMicros } from './db';
import { ApiError } from './errors';
import { AuthUser, Req, SessionRow } from './http';
import { isDict, pyJsonLoads, PyValue } from './pyjson';
import { PyTypeError, PyValueError, pyInt } from './text';

export const JWT_SECRET =
  process.env.JWT_SECRET || 'django-insecure-2jr-1j1%i(%pqej_8_ujp9l2n1vl%^i9y390o^n&nj_(z8!+ke';
const envInt = (name: string, dflt: number) => {
  const v = process.env[name];
  return v !== undefined && /^\s*-?\d+\s*$/.test(v) ? parseInt(v, 10) : dflt;
};
export const ACCESS_TOKEN_EXPIRE_SECONDS = envInt('JWT_ACCESS_TOKEN_EXPIRE_SECONDS', 300);
export const REFRESH_TOKEN_EXPIRE_SECONDS = envInt('JWT_REFRESH_TOKEN_EXPIRE_SECONDS', 365 * 3600);
export const SESSION_EXPIRE_SECONDS = envInt('JWT_SESSION_EXPIRE_SECONDS', 365 * 3600);
export const REFRESH_TOKEN_REUSE_GRACE_SECONDS = envInt('JWT_REFRESH_TOKEN_REUSE_GRACE_SECONDS', 30);

// ---------------------------------------------------------------------------
// Passwords: django.contrib.auth.hashers.PBKDF2PasswordHasher

const RANDOM_STRING_CHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const PBKDF2_ITERATIONS = 1_000_000;

export function randomString(n: number): string {
  let s = '';
  for (let i = 0; i < n; i++) s += RANDOM_STRING_CHARS[randomInt(RANDOM_STRING_CHARS.length)];
  return s;
}

function pbkdf2Async(password: string, salt: string, iterations: number): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    pbkdf2(Buffer.from(password, 'utf8'), Buffer.from(salt, 'utf8'), iterations, 32, 'sha256', (err, key) =>
      err ? reject(err) : resolve(key),
    ),
  );
}

export async function makePassword(password: string): Promise<string> {
  const salt = randomString(22);
  const hash = (await pbkdf2Async(password, salt, PBKDF2_ITERATIONS)).toString('base64');
  return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${salt}$${hash}`;
}

export async function checkPassword(password: string, encoded: string): Promise<boolean> {
  if (!encoded || encoded.startsWith('!')) return false;
  const parts = encoded.split('$');
  if (parts.length < 4 || parts[0] !== 'pbkdf2_sha256') return false;
  const iterations = parseInt(parts[1], 10);
  const salt = parts[2];
  const hash = parts.slice(3).join('$');
  if (!Number.isFinite(iterations) || iterations <= 0) return false;
  const computed = (await pbkdf2Async(password, salt, iterations)).toString('base64');
  const a = Buffer.from(computed);
  const b = Buffer.from(hash);
  return a.length === b.length && timingSafeEqual(a, b);
}

// ---------------------------------------------------------------------------
// Tokens: jwt_ninja.cryptography (PyJWT, HS256)

/** secrets.token_urlsafe(32) */
export function tokenUrlsafe(): string {
  return randomBytes(32).toString('base64url');
}

export function generateJwt(claims: Record<string, unknown>): string {
  return jwt.sign(claims, JWT_SECRET, { algorithm: 'HS256', noTimestamp: true });
}

function b64urlDecodeLenient(seg: string): Buffer {
  // base64.urlsafe_b64decode without validation drops characters outside the alphabet.
  let s = seg.replace(/[^A-Za-z0-9\-_=]/g, '');
  const firstPad = s.indexOf('=');
  if (firstPad >= 0) s = s.slice(0, firstPad);
  if (s.length % 4 === 1) throw new JwtInvalid();
  return Buffer.from(s, 'base64url');
}

class JwtInvalid extends Error {}
class JwtExpired extends Error {}

export interface JwtPayload {
  type: 'access' | 'refresh';
  exp: number;
  jti: string | null;
  user_id: number;
  session_id: string;
}

/**
 * jwt_ninja.cryptography.decode_jwt(token, JWTPayload). Raises JwtExpired,
 * JwtInvalid, or a plain error for the cases where PyJWT itself crashes with a
 * TypeError (those are not converted into APIError by the caller).
 */
function decodeJwt(token: string): JwtPayload {
  const lastDot = token.lastIndexOf('.');
  if (lastDot < 0) throw new JwtInvalid();
  const signingInput = token.slice(0, lastDot);
  const cryptoSeg = token.slice(lastDot + 1);
  const firstDot = signingInput.indexOf('.');
  if (firstDot < 0) throw new JwtInvalid();
  const headerSeg = signingInput.slice(0, firstDot);
  const payloadSeg = signingInput.slice(firstDot + 1);

  let header: PyValue;
  let payloadBytes: Buffer;
  let signature: Buffer;
  try {
    header = pyJsonLoads(b64urlDecodeLenient(headerSeg).toString('utf8'));
    payloadBytes = b64urlDecodeLenient(payloadSeg);
    signature = b64urlDecodeLenient(cryptoSeg);
  } catch {
    throw new JwtInvalid();
  }
  if (!isDict(header)) throw new JwtInvalid();
  const alg = header.get('alg');
  if (alg !== 'HS256') throw new JwtInvalid();
  if (header.has('kid') && typeof header.get('kid') !== 'string') throw new JwtInvalid();
  const expected = createHmac('sha256', JWT_SECRET).update(Buffer.from(signingInput, 'utf8')).digest();
  if (expected.length !== signature.length || !timingSafeEqual(expected, signature)) throw new JwtInvalid();

  let payload: PyValue;
  try {
    payload = pyJsonLoads(payloadBytes.toString('utf8'));
  } catch {
    throw new JwtInvalid();
  }
  if (!isDict(payload)) throw new JwtInvalid();
  if (!payload.has('exp')) throw new JwtInvalid();
  const now = Date.now() / 1000;
  const claimInt = (name: string): number => {
    try {
      return pyInt(payload instanceof Map ? payload.get(name) : undefined);
    } catch (e) {
      if (e instanceof PyValueError) throw new JwtInvalid();
      throw e;
    }
  };
  if (payload.has('iat')) claimInt('iat');
  if (payload.has('nbf') && claimInt('nbf') > now) throw new JwtInvalid();
  const exp = claimInt('exp');
  if (exp <= now) throw new JwtExpired();
  if (payload.has('aud') && payload.get('aud')) throw new JwtInvalid();
  if (payload.has('sub') && typeof payload.get('sub') !== 'string') throw new JwtInvalid();
  if (payload.has('jti') && typeof payload.get('jti') !== 'string') throw new JwtInvalid();

  // pydantic JWTPayload(**payload)
  const type = payload.get('type');
  if (type !== 'access' && type !== 'refresh') throw new JwtInvalid();
  const laxInt = (v: PyValue | undefined): number => {
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (typeof v === 'number' && Number.isFinite(v) && Number.isInteger(v)) return v;
    if (typeof v === 'string' && /^\s*[+-]?\d+(\.0*)?\s*$/.test(v)) return Math.trunc(Number(v.trim()));
    throw new JwtInvalid();
  };
  const pExp = laxInt(payload.get('exp'));
  const jtiV = payload.has('jti') ? payload.get('jti') : null;
  if (jtiV !== null && typeof jtiV !== 'string') throw new JwtInvalid();
  const userId = laxInt(payload.get('user_id'));
  const sessionId = payload.get('session_id');
  if (typeof sessionId !== 'string') throw new JwtInvalid();
  return { type, exp: pExp, jti: jtiV as string | null, user_id: userId, session_id: sessionId };
}

// ---------------------------------------------------------------------------
// Sessions: jwt_ninja.models.Session

export interface SessionData {
  id: string;
  user_id: number;
  created_at: string;
  updated_at: string;
  expired_at: string | null;
  ip_address: string | null;
  data: unknown;
  previous_refresh_jti: string | null;
  refresh_jti: string | null;
  rotated_at: string | null;
  location: unknown;
  user_agent: string;
}

const SESSION_COLS = `id, user_id, created_at, updated_at, expired_at, host(ip_address) AS ip_address, data, previous_refresh_jti, refresh_jti, rotated_at, location, user_agent`;

export async function createSession(db: Queryable, userId: number, ip: string | null, userAgent = ''): Promise<SessionData> {
  const current = nowMicros();
  const created = nowMicros();
  const updated = nowMicros();
  const expired = SESSION_EXPIRE_SECONDS > 0 ? microsToDb(current + BigInt(SESSION_EXPIRE_SECONDS) * 1000000n) : null;
  const id = tokenUrlsafe();
  const res = await db.query(
    `INSERT INTO "jwt_ninja_session" ("id", "created_at", "updated_at", "expired_at", "ip_address", "user_agent", "location", "user_id", "data", "refresh_jti", "previous_refresh_jti", "rotated_at")
     VALUES ($1, $2, $3, $4, $5, $6, NULL, $7, '{}'::jsonb, NULL, NULL, NULL)
     RETURNING ${SESSION_COLS}`,
    [id, microsToDb(created), microsToDb(updated), expired, ip, userAgent, userId],
  );
  return res.rows[0];
}

export async function getSession(db: Queryable, id: string): Promise<SessionData | undefined> {
  return (await db.query(`SELECT ${SESSION_COLS} FROM "jwt_ninja_session" WHERE "id" = $1`, [id])).rows[0];
}

export function sessionExpired(s: SessionData): boolean {
  return s.expired_at !== null && dbToMicros(s.expired_at) < nowMicros();
}

/** helpers.jwt_utils.create_jwt_token */
export async function createJwtToken(db: Db, user: AuthUser): Promise<string> {
  const session = await createSession(db, user.id, '127.0.0.1');
  const now = Math.floor(Date.now() / 1000);
  return generateJwt({ type: 'access', exp: now + ACCESS_TOKEN_EXPIRE_SECONDS, user_id: user.id, session_id: session.id });
}

export const USER_COLS = `"id", "password", "last_login", "is_superuser", "is_staff", "is_active", "date_joined", "email", "username", "bio", "image"`;

const INT8_MIN = -9223372036854775808n;
const INT8_MAX = 9223372036854775807n;

export async function getActiveUser(db: Queryable, id: number): Promise<AuthUser | undefined> {
  if (!Number.isSafeInteger(id) || BigInt(id) < INT8_MIN || BigInt(id) > INT8_MAX) return undefined;
  return (await db.query(`SELECT ${USER_COLS} FROM "accounts_user" WHERE ("id" = $1 AND "is_active")`, [String(id)])).rows[0];
}

export interface AuthDetails {
  user: AuthUser;
  session: SessionData;
}

/**
 * helpers.jwt_utils.TokenAuth.authenticate (strict=false) and
 * jwt_ninja.auth_classes.JWTAuth.authenticate (strict=true).
 */
export async function authenticateToken(db: Db, token: string, strict: boolean): Promise<AuthDetails> {
  let payload: JwtPayload;
  try {
    payload = decodeJwt(token);
  } catch (e) {
    if (e instanceof JwtExpired) throw new ApiError('expired_token', 401);
    if (e instanceof JwtInvalid) throw new ApiError('invalid_token', 401);
    throw e;
  }
  if (strict && payload.type !== 'access') throw new ApiError('invalid_token_type', 401);
  const session = await getSession(db, payload.session_id);
  if (!session) throw new ApiError('session_not_found', 401);
  if (sessionExpired(session)) throw new ApiError('session_expired', 401);
  if (strict && Number(session.user_id) !== payload.user_id) throw new ApiError('invalid_token', 401);
  const user = await getActiveUser(db, payload.user_id);
  if (!user) throw new ApiError('invalid_user', 401);
  return { user, session };
}

/** helpers.jwt_utils.TokenAuth.__call__: "Token " or "Bearer " prefix. */
export async function tokenAuth(db: Db, req: Req, passEven: boolean): Promise<AuthDetails | 'anonymous' | null> {
  const value = req.header('authorization');
  if (!value) {
    if (passEven) {
      req.user = null;
      return 'anonymous';
    }
    return null;
  }
  let token: string;
  if (value.startsWith('Token ')) token = value.slice(6);
  else if (value.startsWith('Bearer ')) token = value.slice(7);
  else {
    if (passEven) {
      req.user = null;
      return 'anonymous';
    }
    return null;
  }
  try {
    const details = await authenticateToken(db, token, false);
    req.user = details.user;
    req.session = details.session as unknown as SessionRow;
    return details;
  } catch (e) {
    if (e instanceof ApiError && passEven) {
      req.user = null;
      return 'anonymous';
    }
    throw e;
  }
}

/** ninja.security.HttpBearer.__call__ + jwt_ninja JWTAuth */
export async function jwtAuth(db: Db, req: Req): Promise<AuthDetails | null> {
  const value = req.header('authorization');
  if (!value) return null;
  const parts = value.split(' ');
  if (parts[0].toLowerCase() !== 'bearer') return null;
  const token = parts.slice(1).join(' ');
  const details = await authenticateToken(db, token, true);
  req.user = details.user;
  req.session = details.session as unknown as SessionRow;
  return details;
}

/** jwt_ninja.api.new_refresh_token: decoding and session lookup. */
export async function authenticateTokenRefresh(db: Db, token: string): Promise<{ payload: JwtPayload; session: SessionData | undefined }> {
  let payload: JwtPayload;
  try {
    payload = decodeJwt(token);
  } catch (e) {
    if (e instanceof JwtExpired) throw new ApiError('expired_token', 401);
    if (e instanceof JwtInvalid) throw new ApiError('invalid_token', 401);
    throw e;
  }
  if (payload.type !== 'refresh') throw new ApiError('invalid_token_type', 400);
  return { payload, session: await getSession(db, payload.session_id) };
}

export { PyTypeError };
