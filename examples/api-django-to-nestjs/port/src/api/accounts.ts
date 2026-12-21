import { Db, nowMicros, microsToDb } from '../core/db';
import { AuthorizationError, Http404, NinjaValidationError } from '../core/errors';
import { AuthUser, Req, Resp } from '../core/http';
import { checkPassword, createJwtToken, makePassword, USER_COLS } from '../core/auth';
import { isDict, PyValue } from '../core/pyjson';
import { cpLen } from '../core/text';
import {
  Collector,
  emailFormat,
  getterAttr,
  MISSING,
  MSG,
  notBlank,
  notBlankBefore,
  strField,
} from '../core/validation';
import { authorFollowed } from '../core/effects';
import { apiResponse, readJsonBody } from './ninja';
import { isFollowing, profileJson, userByUsername } from './data';

const BODY = ['body', 'data'];

/** Body of `data: <Schema>`: a missing body is the single error {"data": "Field required"}. */
export function bodyOrRequired(req: Req, c: Collector): PyValue | typeof MISSING {
  const b = readJsonBody(req);
  if (!b.present) {
    c.add(BODY, MSG.required);
    return MISSING;
  }
  return b.value;
}

function userJson(u: AuthUser, token: string) {
  return { username: u.username, email: u.email, bio: u.bio || null, image: u.image || null, token };
}

function mineJson(u: AuthUser, token: string) {
  return { email: u.email, bio: u.bio || null, image: u.image || null, username: u.username, token };
}

/** helpers.exceptions.clean_integrity_error for a psycopg UniqueViolation. */
export function cleanIntegrityError(e: any): string | null {
  if (!e || e.code !== '23505') return null;
  const detail: string = e.detail || '';
  const m = /\(([^)]*)\)/.exec(detail);
  return m ? m[1] : null;
}

// POST /api/users
export async function register(db: Db, req: Req): Promise<Resp> {
  const c = new Collector();
  const data = bodyOrRequired(req, c);
  let email: string | undefined;
  let password: string | undefined;
  let username: string | undefined;
  if (data !== MISSING) {
    const user = getterAttr(data, 'user');
    const loc = [...BODY, 'user'];
    if (user === MISSING) c.add(loc, MSG.required);
    else {
      password = strField(c, [...loc, 'password'], getterAttr(user, 'password'), { before: notBlankBefore, maxLength: 128 });
      email = strField(c, [...loc, 'email'], getterAttr(user, 'email'), { before: notBlankBefore, after: [emailFormat] });
      username = strField(c, [...loc, 'username'], getterAttr(user, 'username'), { before: notBlankBefore, maxLength: 60 });
    }
  }
  if (c.errors.length) throw new NinjaValidationError(c.errors);

  const hashed = await makePassword(password!);
  const joined = microsToDb(nowMicros());
  let row: AuthUser;
  try {
    row = (
      await db.query(
        `INSERT INTO "accounts_user" ("password", "last_login", "is_superuser", "is_staff", "is_active", "date_joined", "email", "username", "bio", "image")
         VALUES ($1, NULL, false, false, true, $2, $3, $4, '', NULL) RETURNING ${USER_COLS}`,
        [hashed, joined, email, username],
      )
    ).rows[0];
  } catch (e: any) {
    if (e && typeof e.code === 'string' && e.code.startsWith('23')) {
      const field = cleanIntegrityError(e) || 'unknown';
      return apiResponse(409, { errors: { [field]: ['has already been taken'] } });
    }
    throw e;
  }
  const token = await createJwtToken(db, row);
  return apiResponse(201, { user: userJson(row, token) });
}

// POST /api/users/login
export async function login(db: Db, req: Req): Promise<Resp> {
  const c = new Collector();
  const data = bodyOrRequired(req, c);
  let email: string | undefined;
  let password: string | undefined;
  if (data !== MISSING) {
    const user = getterAttr(data, 'user');
    const loc = [...BODY, 'user'];
    if (user === MISSING) c.add(loc, MSG.required);
    else {
      password = strField(c, [...loc, 'password'], getterAttr(user, 'password'), { maxLength: 128, after: [notBlank] });
      email = strField(c, [...loc, 'email'], getterAttr(user, 'email'), { after: [notBlank, emailFormat] });
    }
  }
  if (c.errors.length) throw new NinjaValidationError(c.errors);

  const found: AuthUser | undefined = (
    await db.query(`SELECT ${USER_COLS} FROM "accounts_user" WHERE "email" = $1 LIMIT 21`, [email])
  ).rows[0];
  let ok = false;
  if (!found) {
    await makePassword(password!); // ModelBackend runs the hasher once for unknown users
  } else {
    ok = (await checkPassword(password!, found.password)) && found.is_active;
  }
  if (!ok) return apiResponse(401, { errors: { credentials: ['invalid'] } });
  const token = await createJwtToken(db, found!);
  return apiResponse(200, { user: userJson(found!, token) });
}

// GET /api/user
export async function getUser(db: Db, req: Req): Promise<Resp> {
  const u = req.user!;
  const token = await createJwtToken(db, u);
  return apiResponse(200, { user: mineJson(u, token) });
}

type Upd = { kind: 'empty' } | { kind: 'value'; value: string };

// PUT /api/user
export async function putUser(db: Db, req: Req): Promise<Resp> {
  const c = new Collector();
  const data = bodyOrRequired(req, c);
  const fields: Record<string, Upd> = {};
  if (data !== MISSING) {
    const user = getterAttr(data, 'user');
    const loc = [...BODY, 'user'];
    if (user === MISSING) c.add(loc, MSG.required);
    else {
      for (const name of ['email', 'bio', 'image', 'username', 'password']) {
        const v = getterAttr(user, name);
        const floc = [...loc, name];
        if (v === MISSING) {
          fields[name] = { kind: 'empty' };
          continue;
        }
        // Annotated[str | None | _Empty, AfterValidator(none_to_blank)]
        let value: string;
        if (v === null) value = '';
        else if (typeof v === 'string') value = v;
        else if (isDict(v)) {
          fields[name] = { kind: 'empty' };
          continue;
        } else {
          c.add([...floc, 'str'], MSG.str);
          c.add([...floc, '_Empty'], MSG.modelType('_Empty'));
          continue;
        }
        if (['email', 'username', 'password'].includes(name) && value === '') {
          c.add(floc, MSG.blank);
          continue;
        }
        if (name === 'email') {
          const r = emailFormat(value);
          if (typeof r !== 'string') {
            c.add(floc, r.error);
            continue;
          }
          value = r;
        }
        if (name === 'password') {
          const n = cpLen(value);
          if (n > 0 && n < 8) {
            c.add(floc, MSG.minPassword);
            continue;
          }
        }
        fields[name] = { kind: 'value', value };
      }
    }
  }
  if (c.errors.length) throw new NinjaValidationError(c.errors);

  const u: AuthUser = { ...req.user! };
  for (const word of ['email', 'bio', 'image', 'username'] as const) {
    const f = fields[word];
    if (f.kind === 'value') (u as any)[word] = f.value;
  }
  if (fields.password.kind === 'value') u.password = await makePassword(fields.password.value);
  await db.query(
    `UPDATE "accounts_user" SET "password" = $1, "last_login" = $2, "is_superuser" = $3, "is_staff" = $4, "is_active" = $5, "date_joined" = $6, "email" = $7, "username" = $8, "bio" = $9, "image" = $10 WHERE "id" = $11`,
    [u.password, u.last_login, u.is_superuser, u.is_staff, u.is_active, u.date_joined, u.email, u.username, u.bio, u.image, String(u.id)],
  );
  req.user = u;
  const token = await createJwtToken(db, u);
  return apiResponse(200, { user: mineJson(u, token) });
}

// GET /api/profiles/{username}
export async function getProfile(db: Db, req: Req, params: Record<string, string>): Promise<Resp> {
  const profile = await userByUsername(db, params.username);
  if (!profile) throw new Http404('profile');
  const viewer = req.user ?? null;
  const following = viewer ? await isFollowing(db, profile.id, viewer.id) : false;
  return apiResponse(200, { profile: profileJson(profile, following) });
}

// POST /api/profiles/{username}/follow
export async function follow(db: Db, req: Req, params: Record<string, string>): Promise<Resp> {
  const me = req.user!;
  const profile = await userByUsername(db, params.username);
  if (!profile) throw new Http404('profile');
  if (Number(profile.id) === Number(me.id)) throw new AuthorizationError();
  if (await isFollowing(db, profile.id, me.id)) return apiResponse(409, null);
  await db.query(
    `INSERT INTO "accounts_user_followers" ("from_user_id", "to_user_id") VALUES ($1, $2) ON CONFLICT DO NOTHING`,
    [String(profile.id), String(me.id)],
  );
  await authorFollowed(profile, me);
  const following = await isFollowing(db, profile.id, me.id);
  return apiResponse(200, { profile: profileJson(profile, following) });
}

// DELETE /api/profiles/{username}/follow
export async function unfollow(db: Db, req: Req, params: Record<string, string>): Promise<Resp> {
  const me = req.user!;
  const profile = await userByUsername(db, params.username);
  if (!profile) throw new Http404('profile');
  if (Number(profile.id) === Number(me.id)) throw new AuthorizationError();
  if (!(await isFollowing(db, profile.id, me.id))) return apiResponse(409, null);
  await db.query(
    `DELETE FROM "accounts_user_followers" WHERE ("accounts_user_followers"."from_user_id" = $1 AND "accounts_user_followers"."to_user_id" IN ($2))`,
    [String(profile.id), String(me.id)],
  );
  const following = await isFollowing(db, profile.id, me.id);
  return apiResponse(200, { profile: profileJson(profile, following) });
}
