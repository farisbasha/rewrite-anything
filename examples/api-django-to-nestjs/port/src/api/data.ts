import { Db, Queryable, dbToJson, microsToDb, nowMicros } from '../core/db';
import { AuthUser } from '../core/http';
import { USER_COLS } from '../core/auth';
import { cpCompare, pySetOrder } from '../core/text';

export const INT8_MIN = -9223372036854775808n;
export const INT8_MAX = 9223372036854775807n;

export async function userByUsername(db: Queryable, username: string): Promise<AuthUser | undefined> {
  return (await db.query(`SELECT ${USER_COLS} FROM "accounts_user" WHERE "username" = $1`, [username])).rows[0];
}

export async function userById(db: Queryable, id: number): Promise<AuthUser | undefined> {
  return (await db.query(`SELECT ${USER_COLS} FROM "accounts_user" WHERE "id" = $1`, [String(id)])).rows[0];
}

/** `profile.followers.filter(pk=viewer.id).exists()` */
export async function isFollowing(db: Queryable, profileId: number, viewerId: number): Promise<boolean> {
  const r = await db.query(
    `SELECT 1 AS "a" FROM "accounts_user" INNER JOIN "accounts_user_followers" ON ("accounts_user"."id" = "accounts_user_followers"."to_user_id") WHERE ("accounts_user_followers"."from_user_id" = $1 AND "accounts_user"."id" = $2) LIMIT 1`,
    [String(profileId), String(viewerId)],
  );
  return r.rows.length > 0;
}

/** accounts.schemas.ProfileSchema */
export function profileJson(u: AuthUser, following: boolean) {
  return { username: u.username, following, bio: u.bio || null, image: u.image || null };
}

/** ProfileSchema.resolve_following through the request user (anonymous => false). */
export async function profileFor(db: Queryable, u: AuthUser, viewer: AuthUser | null) {
  const following = viewer ? await isFollowing(db, u.id, viewer.id) : false;
  return profileJson(u, following);
}

export interface ArticleRow {
  id: number;
  title: string;
  summary: string;
  content: string;
  created: string;
  updated: string;
  slug: string;
  author_id: number;
  num_favorites: number;
  is_favorite: boolean;
}

/** SELECT of Article.objects.with_favorites(user) */
export function articleSelect(viewerParam: string | null): string {
  const fav = viewerParam
    ? `EXISTS(SELECT 1 FROM "articles_article_favorites" U1 WHERE (U1."user_id" = ${viewerParam} AND U1."article_id" = a."id"))`
    : 'false';
  return `SELECT a."id", a."title", a."summary", a."content", a."created", a."updated", a."slug", a."author_id",
    (SELECT COUNT(*) FROM "articles_article_favorites" f WHERE f."article_id" = a."id") AS "num_favorites",
    ${fav} AS "is_favorite"
    FROM "articles_article" a`;
}

export async function articleTags(db: Queryable, articleId: number): Promise<string[]> {
  const r = await db.query(
    `SELECT t."name" FROM "articles_tag" t INNER JOIN "articles_article_tags" at ON (t."id" = at."tag_id") WHERE at."article_id" = $1`,
    [String(articleId)],
  );
  return r.rows.map((x: { name: string }) => x.name).sort(cpCompare);
}

/** articles.schemas.ArticleOutSchema / ArticleListOutSchema */
export async function articleJson(
  db: Queryable,
  a: ArticleRow,
  viewer: AuthUser | null,
  withBody: boolean,
  overrides: { updated?: string } = {},
) {
  const author = await userById(db, a.author_id);
  const out: Record<string, unknown> = {
    slug: a.slug,
    title: a.title,
    description: a.summary,
  };
  if (withBody) out.body = a.content;
  out.createdAt = dbToJson(a.created);
  out.updatedAt = overrides.updated ?? dbToJson(a.updated);
  out.favorited = !!a.is_favorite;
  out.favoritesCount = Number(a.num_favorites);
  out.author = await profileFor(db, author!, viewer);
  out.tagList = await articleTags(db, a.id);
  return out;
}

/** Tag.objects.get_or_create(name=name)[0].id */
export async function tagGetOrCreate(db: Db, name: string): Promise<number> {
  const found = await db.one(`SELECT "id" FROM "articles_tag" WHERE "name" = $1 LIMIT 21`, [name]);
  if (found) return Number(found.id);
  try {
    return await db.atomic(async (q) => {
      const r = await q.query(`INSERT INTO "articles_tag" ("name") VALUES ($1) RETURNING "id"`, [name]);
      return Number(r.rows[0].id);
    });
  } catch (e: any) {
    if (e && e.code === '23505') {
      const again = await db.one(`SELECT "id" FROM "articles_tag" WHERE "name" = $1 LIMIT 21`, [name]);
      if (again) return Number(again.id);
    }
    throw e;
  }
}

/**
 * ManyRelatedManager.add() on an auto-created through table: one bulk INSERT
 * ... ON CONFLICT DO NOTHING in the iteration order of the Python set of ids.
 */
export async function m2mAdd(q: Queryable, table: string, sourceCol: string, targetCol: string, sourceId: number, targetIds: number[]) {
  if (!targetIds.length) return;
  const ordered = pySetOrder(targetIds);
  const values: string[] = [];
  const params: string[] = [];
  ordered.forEach((t, i) => {
    values.push(`($${i * 2 + 1}, $${i * 2 + 2})`);
    params.push(String(sourceId), String(t));
  });
  await q.query(
    `INSERT INTO "${table}" ("${sourceCol}", "${targetCol}") VALUES ${values.join(', ')} ON CONFLICT DO NOTHING`,
    params,
  );
}

/** ManyRelatedManager.set(objs) */
export async function m2mSet(q: Queryable, table: string, sourceCol: string, targetCol: string, sourceId: number, targetIds: number[]) {
  const existing = await q.query(`SELECT "${targetCol}" AS "t" FROM "${table}" WHERE "${sourceCol}" = $1`, [String(sourceId)]);
  const oldIds = new Set<number>(existing.rows.map((r: { t: number }) => Number(r.t)));
  const newIds: number[] = [];
  for (const id of targetIds) {
    if (oldIds.has(id)) oldIds.delete(id);
    else newIds.push(id);
  }
  if (oldIds.size) {
    const ids = [...oldIds].map(String);
    await q.query(
      `DELETE FROM "${table}" WHERE ("${sourceCol}" = $1 AND "${targetCol}" = ANY($2::bigint[]))`,
      [String(sourceId), ids],
    );
  }
  await m2mAdd(q, table, sourceCol, targetCol, sourceId, newIds);
}

export const nowDb = () => microsToDb(nowMicros());
