import { randomUUID } from 'crypto';
import { Db, Queryable, microsToDb, microsToJson, nowMicros } from '../core/db';
import { AuthorizationError, Http404, NinjaValidationError, SuspiciousOperation } from '../core/errors';
import { AuthUser, Req, Resp } from '../core/http';
import { PyValue } from '../core/pyjson';
import { pydanticStrToInt, slugify } from '../core/text';
import { Collector, getterAttr, MISSING, MSG, notBlank, strField, strListField } from '../core/validation';
import { articlePublished } from '../core/effects';
import { apiResponse } from './ninja';
import { bodyOrRequired, cleanIntegrityError } from './accounts';
import { articleJson, ArticleRow, articleSelect, m2mAdd, m2mSet, tagGetOrCreate, userById } from './data';

const BODY = ['body', 'data'];

async function articleBy(db: Queryable, where: string, params: unknown[], viewer: AuthUser | null): Promise<ArticleRow | undefined> {
  const vp = viewer ? `$${params.length + 1}` : null;
  const all = viewer ? [...params, String(viewer.id)] : params;
  const r = await db.query(`${articleSelect(vp)} WHERE ${where} LIMIT 21`, all);
  return r.rows[0];
}

/** Query parameters `limit: int = 20, offset: int = 0` (plus optional str filters). */
function intQuery(c: Collector, req: Req, name: string, dflt: bigint): bigint {
  const list = req.query().map.get(name);
  if (!list) return dflt;
  const v = pydanticStrToInt(list[list.length - 1]);
  if (v === null) {
    c.add(['query', name], MSG.intParse);
    return dflt;
  }
  if (v === 'size') {
    c.add(['query', name], MSG.intSize);
    return dflt;
  }
  return v;
}

function strQuery(req: Req, name: string): string | null {
  const list = req.query().map.get(name);
  return list ? list[list.length - 1] : null;
}

function checkFieldCount(req: Req) {
  if (req.query().fieldCount > 1000) throw new SuspiciousOperation('The number of GET/POST parameters exceeded settings.DATA_UPLOAD_MAX_NUMBER_FIELDS.');
}

/**
 * queryset[offset : offset + limit] following QuerySet.__getitem__ / set_limits.
 * Returns null for an empty slice, otherwise the LIMIT/OFFSET clause.
 */
function sliceClause(offset: bigint, limit: bigint): string | null {
  const stop = offset + limit;
  if (offset < 0n || stop < 0n) throw new Error('Negative indexing is not supported.');
  const high = stop;
  const low = high < offset ? high : offset;
  if (low === high) return null;
  const lim = high - low;
  return [lim ? `LIMIT ${lim}` : '', low ? `OFFSET ${low}` : ''].filter(Boolean).join(' ');
}

async function listWith(
  db: Db,
  req: Req,
  where: string,
  params: unknown[],
  viewer: AuthUser | null,
  offset: bigint,
  limit: bigint,
) {
  const clause = sliceClause(offset, limit);
  let rows: ArticleRow[] = [];
  if (clause !== null) {
    const vp = viewer ? `$${params.length + 1}` : null;
    const all = viewer ? [...params, String(viewer.id)] : params;
    rows = (await db.query(`${articleSelect(vp)} WHERE ${where} ORDER BY a."created" DESC ${clause}`, all)).rows;
  }
  const out = [];
  for (const a of rows) out.push(await articleJson(db, a, viewer, false));
  const count = Number((await db.one(`SELECT COUNT(*) AS "n" FROM "articles_article" a WHERE ${where}`, params)).n);
  return { articles: out, count };
}

// GET /api/articles/feed
export async function feed(db: Db, req: Req): Promise<Resp> {
  checkFieldCount(req);
  const c = new Collector();
  const limit = intQuery(c, req, 'limit', 20n);
  const offset = intQuery(c, req, 'offset', 0n);
  if (c.errors.length) throw new NinjaValidationError(c.errors);
  const me = req.user!;
  const where = `a."author_id" IN (SELECT U0."from_user_id" FROM "accounts_user_followers" U0 WHERE U0."to_user_id" = $1)`;
  const { articles, count } = await listWith(db, req, where, [String(me.id)], me, offset, limit);
  return apiResponse(200, { articlesCount: count, articles });
}

// GET /api/articles
export async function listArticles(db: Db, req: Req): Promise<Resp> {
  checkFieldCount(req);
  const c = new Collector();
  const tag = strQuery(req, 'tag');
  const author = strQuery(req, 'author');
  const favorited = strQuery(req, 'favorited');
  const limit = intQuery(c, req, 'limit', 20n);
  const offset = intQuery(c, req, 'offset', 0n);
  if (c.errors.length) throw new NinjaValidationError(c.errors);
  // request.user here is AuthenticationMiddleware's lazy user: reading it loads the session.
  const viewer = req.currentUser();
  const conds: string[] = ['true'];
  const params: unknown[] = [];
  if (tag) {
    params.push(tag);
    conds.push(
      `EXISTS(SELECT 1 FROM "articles_article_tags" at INNER JOIN "articles_tag" t ON (at."tag_id" = t."id") WHERE at."article_id" = a."id" AND t."name" = $${params.length})`,
    );
  }
  if (author) {
    params.push(author);
    conds.push(`a."author_id" IN (SELECT u."id" FROM "accounts_user" u WHERE u."username" = $${params.length})`);
  }
  if (favorited) {
    params.push(favorited);
    conds.push(
      `EXISTS(SELECT 1 FROM "articles_article_favorites" af INNER JOIN "accounts_user" fu ON (af."user_id" = fu."id") WHERE af."article_id" = a."id" AND fu."username" = $${params.length})`,
    );
  }
  const { articles, count } = await listWith(db, req, conds.join(' AND '), params, viewer, offset, limit);
  return apiResponse(200, { articles, articlesCount: count });
}

/** Article.save(): slug from the title, made unique with a uuid suffix. */
async function computeSlug(q: Queryable, title: string, selfId: number | null): Promise<string> {
  let slug = slugify(title);
  const r =
    selfId === null
      ? await q.query(`SELECT 1 AS "a" FROM "articles_article" WHERE "slug" = $1 LIMIT 1`, [slug])
      : await q.query(`SELECT 1 AS "a" FROM "articles_article" WHERE ("slug" = $1 AND NOT ("id" = $2)) LIMIT 1`, [
          slug,
          String(selfId),
        ]);
  if (r.rows.length) slug = `${slug}-${randomUUID().replace(/-/g, '').slice(0, 8)}`;
  return slug;
}

interface ArticleIn {
  title?: string | null;
  summary?: string | null;
  content?: string | null;
  tags?: string[];
  set: Set<string>;
}

function validateArticle(c: Collector, data: PyValue, partial: boolean): ArticleIn {
  const out: ArticleIn = { set: new Set() };
  const article = getterAttr(data, 'article');
  const loc = [...BODY, 'article'];
  if (article === MISSING) {
    c.add(loc, MSG.required);
    return out;
  }
  const fields: Array<[keyof ArticleIn, string]> = [
    ['title', 'title'],
    ['summary', 'description'],
    ['content', 'body'],
  ];
  for (const [attr, alias] of fields) {
    const v = getterAttr(article, alias);
    if (partial) {
      if (v === MISSING) continue;
      out.set.add(attr);
      if (v === null) {
        (out as any)[attr] = null;
        continue;
      }
    }
    const s = strField(c, [...loc, alias], v, { after: [notBlank] });
    if (s !== undefined) (out as any)[attr] = s;
  }
  const tags = getterAttr(article, 'tagList');
  if (tags !== MISSING) {
    out.set.add('tags');
    const list = strListField(c, [...loc, 'tagList'], tags);
    if (list) out.tags = list;
  }
  return out;
}

// POST /api/articles
export async function createArticle(db: Db, req: Req): Promise<Resp> {
  const c = new Collector();
  const data = bodyOrRequired(req, c);
  let input: ArticleIn | null = null;
  if (data !== MISSING) input = validateArticle(c, data, false);
  if (c.errors.length) throw new NinjaValidationError(c.errors);
  const me = req.user!;
  const tagIds: number[] = [];
  if (input!.tags) for (const name of input!.tags) tagIds.push(await tagGetOrCreate(db, name));

  let articleId: number;
  try {
    articleId = await db.atomic(async (q) => {
      const slug = await computeSlug(q, input!.title!, null);
      const created = microsToDb(nowMicros());
      const updated = microsToDb(nowMicros());
      const r = await q.query(
        `INSERT INTO "articles_article" ("author_id", "title", "summary", "content", "created", "updated", "slug") VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING "id"`,
        [String(me.id), input!.title, input!.summary, input!.content, created, updated, slug],
      );
      const id = Number(r.rows[0].id);
      if (tagIds.length) await m2mSet(q, 'articles_article_tags', 'article_id', 'tag_id', id, tagIds);
      return id;
    });
  } catch (e: any) {
    if (e && typeof e.code === 'string' && e.code.startsWith('23')) {
      let field = cleanIntegrityError(e) || 'title';
      if (field === 'slug') field = 'title';
      return apiResponse(409, { errors: { [field]: ['has already been taken'] } });
    }
    throw e;
  }
  const article = await articleBy(db, `a."id" = $1`, [String(articleId)], me);
  if (!article) throw new Http404('article');
  const author = await userById(db, article.author_id);
  await articlePublished({ slug: article.slug, title: article.title, author: author!.username });
  return apiResponse(201, { article: await articleJson(db, article, me, true) });
}

// GET /api/articles/{slug}
export async function retrieveArticle(db: Db, req: Req, params: Record<string, string>): Promise<Resp> {
  const viewer = req.user ?? null;
  const article = await articleBy(db, `a."slug" = $1`, [params.slug], viewer);
  if (!article) throw new Http404('article');
  return apiResponse(200, { article: await articleJson(db, article, viewer, true) });
}

// DELETE /api/articles/{slug}
export async function destroyArticle(db: Db, req: Req, params: Record<string, string>): Promise<Resp> {
  const me = req.user!;
  const article = await db.one(`SELECT "id", "author_id" FROM "articles_article" WHERE "slug" = $1 LIMIT 21`, [params.slug]);
  if (!article) throw new Http404('article');
  if (Number(article.author_id) !== Number(me.id)) throw new AuthorizationError();
  const id = String(article.id);
  await db.atomic(async (q) => {
    await q.query(`DELETE FROM "comments_comment" WHERE "article_id" IN ($1)`, [id]);
    await q.query(`DELETE FROM "articles_article_favorites" WHERE "article_id" IN ($1)`, [id]);
    await q.query(`DELETE FROM "articles_article_tags" WHERE "article_id" IN ($1)`, [id]);
    await q.query(`DELETE FROM "articles_article" WHERE "id" IN ($1)`, [id]);
  });
  return new Resp(204, '');
}

// PUT /api/articles/{slug}
export async function updateArticle(db: Db, req: Req, params: Record<string, string>): Promise<Resp> {
  const c = new Collector();
  const data = bodyOrRequired(req, c);
  let input: ArticleIn | null = null;
  if (data !== MISSING) input = validateArticle(c, data, true);
  if (c.errors.length) throw new NinjaValidationError(c.errors);
  const me = req.user!;
  const article = await articleBy(db, `a."slug" = $1`, [params.slug], me);
  if (!article) throw new Http404('article');
  if (Number(article.author_id) !== Number(me.id)) throw new AuthorizationError();

  const tagIds: number[] | null = input!.set.has('tags') ? [] : null;
  if (tagIds && input!.tags) for (const name of input!.tags) tagIds.push(await tagGetOrCreate(db, name));

  const updatedMicros = await db.atomic(async (q) => {
    const sets: string[] = [];
    const vals: unknown[] = [];
    const current: Record<string, string | null> = {
      title: article.title,
      summary: article.summary,
      content: article.content,
    };
    for (const attr of ['title', 'summary', 'content'] as const) {
      if (!input!.set.has(attr)) continue;
      current[attr] = (input as any)[attr];
      vals.push(current[attr]);
      sets.push(`"${attr}" = $${vals.length}`);
      if (attr === 'title') {
        sets.push(`"slug" = $${vals.length + 1}`);
        vals.push(null); // placeholder, filled below
      }
    }
    // Article.save() always recomputes the slug (str(None) is "None").
    const slug = await computeSlug(q, current.title === null ? 'None' : current.title!, article.id);
    const slugIdx = sets.findIndex((s) => s.startsWith('"slug"'));
    if (slugIdx >= 0) vals[Number(/\$(\d+)/.exec(sets[slugIdx])![1]) - 1] = slug;
    const upd = nowMicros();
    vals.push(microsToDb(upd));
    sets.push(`"updated" = $${vals.length}`);
    vals.push(String(article.id));
    await q.query(`UPDATE "articles_article" SET ${sets.join(', ')} WHERE "id" = $${vals.length}`, vals);
    if (tagIds) await m2mSet(q, 'articles_article_tags', 'article_id', 'tag_id', article.id, tagIds);
    article.title = current.title as string;
    article.summary = current.summary as string;
    article.content = current.content as string;
    article.slug = slug;
    return upd;
  });
  return apiResponse(200, { article: await articleJson(db, article, me, true, { updated: microsToJson(updatedMicros) }) });
}

// POST /api/articles/{slug}/favorite
export async function favorite(db: Db, req: Req, params: Record<string, string>): Promise<Resp> {
  const me = req.user!;
  const article = await articleBy(db, `a."slug" = $1`, [params.slug], me);
  if (!article) throw new Http404('article');
  const exists = await db.one(
    `SELECT 1 AS "a" FROM "articles_article_favorites" WHERE "article_id" = $1 AND "user_id" = $2 LIMIT 1`,
    [String(article.id), String(me.id)],
  );
  // `return 409, {...}` with no 409 entry in `response=` raises ConfigError: a 500.
  if (exists) throw new Error('Schema for status 409 is not set in response');
  await m2mAdd(db, 'articles_article_favorites', 'article_id', 'user_id', article.id, [Number(me.id)]);
  const fresh = await articleBy(db, `a."id" = $1`, [String(article.id)], me);
  if (!fresh) throw new Http404('article');
  return apiResponse(200, { article: await articleJson(db, fresh, me, true) });
}

// DELETE /api/articles/{slug}/favorite
export async function unfavorite(db: Db, req: Req, params: Record<string, string>): Promise<Resp> {
  const me = req.user!;
  const article = await articleBy(db, `a."slug" = $1`, [params.slug], me);
  if (!article) throw new Http404('article');
  const exists = await db.one(
    `SELECT 1 AS "a" FROM "articles_article_favorites" WHERE "article_id" = $1 AND "user_id" = $2 LIMIT 1`,
    [String(article.id), String(me.id)],
  );
  if (!exists) throw new Http404('article');
  await db.query(`DELETE FROM "articles_article_favorites" WHERE ("article_id" = $1 AND "user_id" IN ($2))`, [
    String(article.id),
    String(me.id),
  ]);
  const fresh = await articleBy(db, `a."id" = $1`, [String(article.id)], me);
  if (!fresh) throw new Http404('article');
  return apiResponse(200, { article: await articleJson(db, fresh, me, true) });
}

// GET /api/tags
export async function listTags(db: Db): Promise<Resp> {
  const rows = await db.rows(`SELECT "articles_tag"."id", "articles_tag"."name" FROM "articles_tag"`);
  return apiResponse(200, { tags: rows.map((r: { name: string }) => r.name) });
}
