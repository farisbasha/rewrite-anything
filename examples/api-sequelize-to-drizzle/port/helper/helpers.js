// The original's helpers. The model instances are plain rows here, so the association methods they called
// (getAuthor, hasFollower, countFollowers, hasUser, countUsers) are the Drizzle queries below, and the instances'
// toJSON() overrides are the *JSON functions at the end.
const { and, count, eq } = require("drizzle-orm");
const { db, users, followers, favorites } = require("../db");

const slugify = (string) => {
  return string.trim().toLowerCase().replace(/\W|_/g, "-");
};

const appendTagList = (articleTags, article) => {
  const tagList = articleTags.map((tag) => tag.name);

  if (!article) return tagList;
  article.tagList = tagList;
};

/** user.hasFollower(other): Followers.userId is the followed user, Followers.followerId the follower. */
const hasFollower = async (userId, follower) => {
  if (!follower) return false;
  const rows = await db
    .select({ id: users.id })
    .from(users)
    .innerJoin(
      followers,
      and(eq(users.id, followers.followerId), eq(followers.userId, userId)),
    )
    .where(eq(users.id, follower.id));
  return rows.length > 0;
};

const countFollowers = async (userId) => {
  const [row] = await db
    .select({ count: count(users.id) })
    .from(users)
    .innerJoin(
      followers,
      and(eq(users.id, followers.followerId), eq(followers.userId, userId)),
    );
  return row.count;
};

/** article.hasUser(user) and article.countUsers(): the Favorites join table. */
const hasFavorite = async (articleId, user) => {
  if (!user) return false;
  const rows = await db
    .select({ id: users.id })
    .from(users)
    .innerJoin(
      favorites,
      and(eq(users.id, favorites.userId), eq(favorites.articleId, articleId)),
    )
    .where(eq(users.id, user.id));
  return rows.length > 0;
};

const countFavorites = async (articleId) => {
  const [row] = await db
    .select({ count: count(users.id) })
    .from(users)
    .innerJoin(
      favorites,
      and(eq(users.id, favorites.userId), eq(favorites.articleId, articleId)),
    );
  return row.count;
};

const appendFavorites = async (loggedUser, article) => {
  const favorited = await hasFavorite(article.id, loggedUser || null);
  article.favorited = loggedUser ? favorited : false;

  const favoritesCount = await countFavorites(article.id);
  article.favoritesCount = favoritesCount;
};

const appendFollowers = async (loggedUser, toAppend) => {
  //
  if (toAppend?.author) {
    // getAuthor() loaded the author again by userId; the include already holds that row
    const authorId = toAppend.userId ?? toAppend.author.id;

    const following = await hasFollower(authorId, loggedUser || null);
    toAppend.author.following = loggedUser ? following : false;

    const followersCount = await countFollowers(authorId);
    toAppend.author.followersCount = followersCount;
    //
  } else {
    // An article or comment without author fell into this branch in the original, on an instance without the
    // user methods.
    if (toAppend && toAppend.kind !== "user")
      throw new TypeError("toAppend.hasFollower is not a function");
    const following = await hasFollower(toAppend.id, loggedUser || null);
    toAppend.following = loggedUser ? following : false;

    const followersCount = await countFollowers(toAppend.id);
    toAppend.followersCount = followersCount;
  }
};

// The models' toJSON(): a user loses id, password and its timestamps; an article its id and userId; a comment its
// articleId and userId. Keys that are undefined are left out, as JSON.stringify does.
const pick = (o, drop) =>
  Object.fromEntries(
    Object.entries(o).filter(([k, v]) => !drop.includes(k) && v !== undefined),
  );
const userJSON = (u) =>
  pick(u, ["kind", "id", "password", "updatedAt", "createdAt"]);
const articleJSON = (a) => {
  const out = pick(a, ["id", "userId"]);
  if (a.author) out.author = userJSON(a.author);
  return out;
};
const commentJSON = (c) => {
  const out = pick(c, ["articleId", "userId"]);
  if (c.author) out.author = userJSON(c.author);
  return out;
};

module.exports = {
  slugify,
  appendTagList,
  appendFavorites,
  appendFollowers,
  hasFollower,
  userJSON,
  articleJSON,
  commentJSON,
};
