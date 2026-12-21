import { Db, dbToJson, microsToDb, microsToJson, nowMicros } from '../core/db';
import { AuthorizationError, Http404, NinjaValidationError } from '../core/errors';
import { AuthUser, Req, Resp } from '../core/http';
import { USER_COLS } from '../core/auth';
import { pydanticStrToInt } from '../core/text';
import { Collector, getterAttr, MISSING, MSG, notBlank, strField } from '../core/validation';
import { commentPosted } from '../core/effects';
import { apiResponse } from './ninja';
import { bodyOrRequired } from './accounts';
import { INT8_MAX, INT8_MIN, profileJson, userById } from './data';

const BODY = ['body', 'data'];

async function articleBySlug(db: Db, slug: string) {
  return db.one(`SELECT "id", "title", "author_id" FROM "articles_article" WHERE "slug" = $1 LIMIT 21`, [slug]);
}

// GET /api/articles/{slug}/comments
export async function listComments(db: Db, req: Req, params: Record<string, string>): Promise<Resp> {
  const article = await articleBySlug(db, params.slug);
  if (!article) throw new Http404('article');
  const viewer = req.user ?? null;
  const following = viewer
    ? `EXISTS(SELECT 1 FROM "accounts_user" U0 INNER JOIN "accounts_user_followers" U1 ON (U0."id" = U1."from_user_id") WHERE (U0."id" = c."author_id" AND U1."to_user_id" = $2))`
    : 'false';
  const sqlParams = viewer ? [String(article.id), String(viewer.id)] : [String(article.id)];
  const rows = await db.rows(
    `SELECT c."id", c."content", c."created", c."updated", c."author_id", ${following} AS "author_following"
     FROM "comments_comment" c
     WHERE (c."deleted_at" IS NULL AND c."article_id" = $1)
     ORDER BY c."created" DESC`,
    sqlParams,
  );
  const comments = [];
  for (const r of rows) {
    const author = await userById(db, r.author_id);
    comments.push({
      id: Number(r.id),
      body: r.content,
      createdAt: dbToJson(r.created),
      updatedAt: dbToJson(r.updated),
      author: profileJson(author!, !!r.author_following),
    });
  }
  return apiResponse(200, { comments });
}

// POST /api/articles/{slug}/comments
export async function createComment(db: Db, req: Req, params: Record<string, string>): Promise<Resp> {
  const c = new Collector();
  const data = bodyOrRequired(req, c);
  let body: string | undefined;
  if (data !== MISSING) {
    const comment = getterAttr(data, 'comment');
    const loc = [...BODY, 'comment'];
    if (comment === MISSING) c.add(loc, MSG.required);
    else body = strField(c, [...loc, 'body'], getterAttr(comment, 'body'), { after: [notBlank] });
  }
  if (c.errors.length) throw new NinjaValidationError(c.errors);
  const me: AuthUser = req.user!;
  const article = await articleBySlug(db, params.slug);
  if (!article) throw new Http404('article');
  const created = nowMicros();
  const updated = nowMicros();
  const r = await db.query(
    `INSERT INTO "comments_comment" ("article_id", "author_id", "content", "created", "updated", "deleted_at") VALUES ($1, $2, $3, $4, $5, NULL) RETURNING "id"`,
    [String(article.id), String(me.id), body, microsToDb(created), microsToDb(updated)],
  );
  const owner = await db.one(`SELECT ${USER_COLS} FROM "accounts_user" WHERE "id" = $1 LIMIT 21`, [String(article.author_id)]);
  await commentPosted(owner, me, article.title, body!);
  return apiResponse(201, {
    comment: {
      id: Number(r.rows[0].id),
      body,
      createdAt: microsToJson(created),
      updatedAt: microsToJson(updated),
      author: profileJson(me, false),
    },
  });
}

// DELETE /api/articles/{slug}/comments/{comment_id}
export async function deleteComment(db: Db, req: Req, params: Record<string, string>): Promise<Resp> {
  const parsed = pydanticStrToInt(params.comment_id);
  if (parsed === null || parsed === 'size') {
    throw new NinjaValidationError([{ loc: ['path', 'comment_id'], msg: parsed === null ? MSG.intParse : MSG.intSize }]);
  }
  const me = req.user!;
  const article = await articleBySlug(db, params.slug);
  if (!article) throw new Http404('article');
  if (parsed < INT8_MIN || parsed > INT8_MAX) throw new Http404('comment');
  const comment = await db.one(
    `SELECT "id", "author_id", "article_id" FROM "comments_comment" WHERE ("deleted_at" IS NULL AND "id" = $1) LIMIT 21`,
    [parsed.toString()],
  );
  if (!comment) throw new Http404('comment');
  const commentArticle = await db.one(`SELECT "author_id" FROM "articles_article" WHERE "id" = $1 LIMIT 21`, [
    String(comment.article_id),
  ]);
  if (Number(comment.author_id) !== Number(me.id) && Number(commentArticle.author_id) !== Number(me.id)) {
    throw new AuthorizationError();
  }
  await db.query(`UPDATE "comments_comment" SET "deleted_at" = $1 WHERE "id" = $2`, [microsToDb(nowMicros()), String(comment.id)]);
  return new Resp(204, '');
}

export { userById };
