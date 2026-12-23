// Article reads whose answer depends on the exact SQL Sequelize sent: a findOne with the tagList include (the tags'
// order is the join's, there is no ORDER BY), and the list of findAndCountAll / getFavorites (articles limited in a
// subquery when the limit is truthy, on the joined rows when it is 0 or NaN; LIMIT and OFFSET written inline, so
// `LIMIT NaN` fails in Postgres as it did; the count over the joined article-tag rows). These are the port's `sql`
// queries; everything else goes through the query builder. The SQL is Sequelize's query log for the same calls.
const { db, sql, literal, toDate } = require("./index");

const ARTICLE_COLS = `"Article"."id", "Article"."slug", "Article"."title", "Article"."description", "Article"."body", "Article"."createdAt", "Article"."updatedAt", "Article"."userId"`;
const TAG_COLS = `"tagList"."name" AS "tagList.name", "tagList->TagList"."articleId" AS "tagList.TagList.articleId", "tagList->TagList"."tagName" AS "tagList.TagList.tagName"`;
const AUTHOR_FULL = `"author"."id" AS "author.id", "author"."username" AS "author.username", "author"."bio" AS "author.bio", "author"."image" AS "author.image", "author"."password" AS "author.password", "author"."createdAt" AS "author.createdAt", "author"."updatedAt" AS "author.updatedAt"`;
const AUTHOR_SHORT = `"author"."id" AS "author.id", "author"."username" AS "author.username", "author"."bio" AS "author.bio", "author"."image" AS "author.image"`;
const TAG_JOIN = `LEFT OUTER JOIN ( "TagList" AS "tagList->TagList" INNER JOIN "Tags" AS "tagList" ON "tagList"."name" = "tagList->TagList"."tagName") ON "Article"."id" = "tagList->TagList"."articleId"`;

/** Sequelize's IN / = for an include's `where`. */
const eqOrIn = (col, v) =>
  Array.isArray(v)
    ? `${col} IN (${v.length ? v.map(literal).join(", ") : "NULL"})`
    : `${col} = ${literal(v)}`;

const tagJoin = (tag) =>
  tag
    ? `INNER JOIN ( "TagList" AS "tagList->TagList" INNER JOIN "Tags" AS "tagList" ON "tagList"."name" = "tagList->TagList"."tagName") ON "Article"."id" = "tagList->TagList"."articleId" AND ${eqOrIn('"tagList"."name"', tag)}`
    : TAG_JOIN;
const authorJoin = (author) =>
  author
    ? `INNER JOIN "Users" AS "author" ON "Article"."userId" = "author"."id" AND ${eqOrIn('"author"."username"', author)}`
    : `LEFT OUTER JOIN "Users" AS "author" ON "Article"."userId" = "author"."id"`;

/** Rows of an Article query with tagList and author, folded the way Sequelize builds instances. */
function fold(rows) {
  const out = [];
  const byId = new Map();
  for (const r of rows) {
    let a = byId.get(r.id);
    if (!a) {
      a = {
        id: r.id,
        slug: r.slug,
        title: r.title,
        description: r.description,
        body: r.body,
        createdAt: toDate(r.createdAt),
        updatedAt: toDate(r.updatedAt),
        userId: r.userId,
        tagList: [],
        author:
          r["author.id"] === null || r["author.id"] === undefined
            ? null
            : {
                id: r["author.id"],
                username: r["author.username"],
                bio: r["author.bio"],
                image: r["author.image"],
              },
      };
      byId.set(r.id, a);
      out.push(a);
    }
    if (r["tagList.name"] !== null && r["tagList.name"] !== undefined)
      a.tagList.push({ name: r["tagList.name"] });
  }
  return out;
}

const rowsOf = async (text) => (await db.execute(sql.raw(text))).rows;

/** Article.findOne({ where: { slug }, include: [tagList, author] }); `short` is the favourite route's author include. */
async function findArticleWithIncludes(slug, short = false) {
  const author = short ? AUTHOR_SHORT : AUTHOR_FULL;
  const rows = await rowsOf(
    `SELECT "Article".*, ${TAG_COLS}, ${author} FROM (SELECT ${ARTICLE_COLS} FROM "Articles" AS "Article" WHERE "Article"."slug" = ${literal(slug)} LIMIT 1) AS "Article" ${TAG_JOIN} LEFT OUTER JOIN "Users" AS "author" ON "Article"."userId" = "author"."id";`,
  );
  return fold(rows)[0] || null;
}

/**
 * The list: { feed: [userIds] } for the feed, { favoritesOf: userId } for getFavorites, `tag` and `author` filters,
 * `limit` and `offset` as the controller computed them (numbers, maybe NaN).
 */
async function listArticles({ feed, favoritesOf, tag, author, limit, offset }) {
  const lim = `LIMIT ${literal(limit)} OFFSET ${literal(offset)}`;
  const fav =
    favoritesOf !== undefined
      ? ` INNER JOIN "Favorites" AS "Favorites" ON "Article"."id" = "Favorites"."articleId" AND "Favorites"."userId" = ${favoritesOf}`
      : "";
  const favCols =
    favoritesOf !== undefined
      ? `, "Favorites"."articleId" AS "Favorites.articleId", "Favorites"."userId" AS "Favorites.userId"`
      : "";
  const feedWhere = feed
    ? `"Article"."userId" IN (${feed.length ? feed.join(", ") : "NULL"})`
    : null;
  let text;
  if (limit) {
    const where = [];
    if (feedWhere) where.push(feedWhere);
    if (tag)
      where.push(
        `( SELECT "TagList"."articleId" FROM "TagList" AS "TagList" INNER JOIN "Tags" AS "Tag" ON "TagList"."tagName" = "Tag"."name" AND ${eqOrIn('"Tag"."name"', tag)} WHERE ("Article"."id" = "TagList"."articleId") LIMIT 1 ) IS NOT NULL`,
      );
    const wh = where.length ? ` WHERE ${where.join(" AND ")}` : "";
    text = author
      ? `SELECT "Article".*, ${TAG_COLS} FROM (SELECT ${ARTICLE_COLS}${favCols}, ${AUTHOR_FULL} FROM "Articles" AS "Article"${fav} ${authorJoin(author)}${wh} ORDER BY "Article"."createdAt" DESC ${lim}) AS "Article" ${tagJoin(tag)} ORDER BY "Article"."createdAt" DESC;`
      : `SELECT "Article".*, ${TAG_COLS}, ${AUTHOR_FULL} FROM (SELECT ${ARTICLE_COLS}${favCols} FROM "Articles" AS "Article"${fav}${wh} ORDER BY "Article"."createdAt" DESC ${lim}) AS "Article" ${tagJoin(tag)} ${authorJoin(author)} ORDER BY "Article"."createdAt" DESC;`;
  } else {
    const wh = feedWhere ? ` WHERE ${feedWhere}` : "";
    text = `SELECT ${ARTICLE_COLS}${favCols}, ${TAG_COLS}, ${AUTHOR_FULL} FROM "Articles" AS "Article"${fav} ${tagJoin(tag)} ${authorJoin(author)}${wh} ORDER BY "Article"."createdAt" DESC ${lim};`;
  }
  return fold(await rowsOf(text));
}

/** The count of findAndCountAll: count("Article"."id") over the same joins, one per article-tag row. */
async function countArticles({ feed, tag, author }) {
  const wh = feed
    ? ` WHERE "Article"."userId" IN (${feed.length ? feed.join(", ") : "NULL"})`
    : "";
  const rows = await rowsOf(
    `SELECT count("Article"."id") AS "count" FROM "Articles" AS "Article" ${tagJoin(tag)} ${authorJoin(author)}${wh};`,
  );
  return Number.parseInt(rows[0].count, 10);
}

module.exports = { findArticleWithIncludes, listArticles, countArticles };
