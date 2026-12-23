const { and, count: countOf, eq, inArray } = require("drizzle-orm");
const {
  AlreadyTakenError,
  FieldRequiredError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} = require("../helper/customErrors");
const {
  appendFollowers,
  appendFavorites,
  appendTagList,
  articleJSON,
  slugify,
} = require("../helper/helpers");
const {
  db,
  articles,
  tags,
  tagList: tagListTable,
  users,
  favorites,
  followers,
  whereEq,
  stringViolations,
} = require("../db");
const {
  findArticleWithIncludes,
  listArticles,
  countArticles,
} = require("../db/articles");

/** article.getTagList(): the join with no ORDER BY, in the order Postgres returns it. */
const getTagList = (articleId) =>
  db
    .select({ name: tags.name })
    .from(tags)
    .innerJoin(
      tagListTable,
      and(
        eq(tags.name, tagListTable.tagName),
        eq(tagListTable.articleId, articleId),
      ),
    );

/** article.addTagList(tag): look for the pair first, insert it when missing. */
const addTagList = async (articleId, name) => {
  const found = await db
    .select()
    .from(tagListTable)
    .where(
      and(
        eq(tagListTable.articleId, articleId),
        inArray(tagListTable.tagName, [name]),
      ),
    );
  if (!found.length)
    await db.insert(tagListTable).values({ articleId, tagName: name }).returning();
};

/** Article.findOne({ where: { slug } }) without includes. */
const findArticle = async (slug) => {
  const [row] = await db
    .select()
    .from(articles)
    .where(whereEq(articles.slug, "slug", slug))
    .limit(1);
  return row || null;
};

//? All Articles - by Author/by Tag/Favorited by user
const allArticles = async (req, res, next) => {
  try {
    const { loggedUser } = req;

    const { author, tag, favorited, limit = 3, offset = 0 } = req.query;
    const searchOptions = {
      ...(tag && { tag }),
      ...(author && { author }),
      limit: parseInt(limit),
      offset: offset * limit,
    };

    let articlesFound = { rows: [], count: 0 };
    if (favorited) {
      const [user] = await db
        .select()
        .from(users)
        .where(whereEq(users.username, "username", favorited))
        .limit(1);
      // user.getFavorites(...) on a user that does not exist
      if (!user)
        throw new TypeError(
          "Cannot read properties of null (reading 'getFavorites')",
        );

      articlesFound.rows = await listArticles({
        ...searchOptions,
        favoritesOf: user.id,
      });
      // user.countFavorites(): the user's favourites, no filter
      const [{ count }] = await db
        .select({ count: countOf(articles.id) })
        .from(articles)
        .innerJoin(
          favorites,
          and(
            eq(articles.id, favorites.articleId),
            eq(favorites.userId, user.id),
          ),
        );
      articlesFound.count = count;
    } else {
      articlesFound = {
        rows: await listArticles(searchOptions),
        count: await countArticles(searchOptions),
      };
    }

    for (let article of articlesFound.rows) {
      const articleTags = await getTagList(article.id);

      appendTagList(articleTags, article);
      await appendFollowers(loggedUser, article);
      await appendFavorites(loggedUser, article);
    }

    res.json({
      articles: articlesFound.rows.map(articleJSON),
      articlesCount: articlesFound.count,
    });
  } catch (error) {
    next(error);
  }
};

//* Create Article
const createArticle = async (req, res, next) => {
  try {
    const { loggedUser } = req;
    if (!loggedUser) throw new UnauthorizedError();

    const { title, description, body, tagList } = req.body.article;
    if (!title) throw new FieldRequiredError("A title");
    if (!description) throw new FieldRequiredError("A description");
    if (!body) throw new FieldRequiredError("An article body");

    const slug = slugify(title);
    const slugInDB = await findArticle(slug);
    if (slugInDB) throw new AlreadyTakenError("Title");

    // Article.create: no transaction, as in the original; a failure in the tag loop leaves the article behind.
    stringViolations([
      ["description", description],
      ["body", body],
    ]);
    const now = new Date();
    const [article] = await db
      .insert(articles)
      .values({
        slug: slug,
        title: title,
        description: description,
        body: body,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    for (const tag of tagList) {
      const [tagInDB] = await db
        .select({ name: tags.name })
        .from(tags)
        .where(whereEq(tags.name, "name", tag.trim()));

      if (tagInDB) {
        await addTagList(article.id, tagInDB.name);
      } else if (tag.length > 2) {
        const [newTag] = await db
          .insert(tags)
          .values({ name: tag.trim() })
          .returning();

        await addTagList(article.id, newTag.name);
      }
    }

    delete loggedUser.token;

    article.tagList = tagList;
    // article.setAuthor(loggedUser): sets userId and saves, which stamps updatedAt again
    article.updatedAt = new Date();
    article.userId = loggedUser.id;
    await db
      .update(articles)
      .set({ userId: loggedUser.id, updatedAt: article.updatedAt })
      .where(eq(articles.id, article.id));
    article.author = loggedUser;
    await appendFollowers(loggedUser, loggedUser);
    await appendFavorites(loggedUser, article);

    res.status(201).json({ article: articleJSON(article) });
  } catch (error) {
    next(error);
  }
};

//* Feed
const articlesFeed = async (req, res, next) => {
  try {
    const { loggedUser } = req;
    if (!loggedUser) throw new UnauthorizedError();

    const { limit = 3, offset = 0 } = req.query;
    // loggedUser.getFollowing()
    const authors = await db
      .select({ id: users.id })
      .from(users)
      .innerJoin(
        followers,
        and(
          eq(users.id, followers.userId),
          eq(followers.followerId, loggedUser.id),
        ),
      );

    const options = {
      feed: authors.map((author) => author.id),
      limit: parseInt(limit),
      offset: offset * limit,
    };
    const rows = await listArticles(options);
    const count = await countArticles(options);

    for (const article of rows) {
      const articleTags = await getTagList(article.id);

      appendTagList(articleTags, article);
      await appendFollowers(loggedUser, article);
      await appendFavorites(loggedUser, article);
    }

    res.json({ articles: rows.map(articleJSON), articlesCount: count });
  } catch (error) {
    next(error);
  }
};

// Single Article by slug
const singleArticle = async (req, res, next) => {
  try {
    const { loggedUser } = req;

    const { slug } = req.params;
    const article = await findArticleWithIncludes(slug);
    if (!article) throw new NotFoundError("Article");

    appendTagList(article.tagList, article);
    await appendFollowers(loggedUser, article);
    await appendFavorites(loggedUser, article);

    res.json({ article: articleJSON(article) });
  } catch (error) {
    next(error);
  }
};

//* Update Article
const updateArticle = async (req, res, next) => {
  try {
    const { loggedUser } = req;
    if (!loggedUser) throw new UnauthorizedError();

    const { slug } = req.params;
    const article = await findArticleWithIncludes(slug);
    if (!article) throw new NotFoundError("Article");

    if (loggedUser.id !== article.author.id) {
      throw new ForbiddenError("article");
    }

    const { title, description, body } = req.body.article;
    const changed = {};
    const assign = (key, value) => {
      if (!Object.is(value, article[key])) changed[key] = value;
      else delete changed[key];
      article[key] = value;
    };
    if (title) {
      assign("slug", slugify(title));
      assign("title", title);
    }
    if (description) assign("description", description);
    if (body) assign("body", body);
    // article.save(): writes only what changed and stamps updatedAt; with nothing changed it sends nothing.
    const fields = ["slug", "title", "description", "body"]
      .filter((k) => k in changed)
      .map((k) => [k, changed[k]]);
    if (fields.length) {
      stringViolations(fields);
      article.updatedAt = new Date();
      await db
        .update(articles)
        .set({ ...Object.fromEntries(fields), updatedAt: article.updatedAt })
        .where(eq(articles.id, article.id));
    }

    appendTagList(article.tagList, article);
    await appendFollowers(loggedUser, article);
    await appendFavorites(loggedUser, article);

    res.json({ article: articleJSON(article) });
  } catch (error) {
    next(error);
  }
};

//* Delete Article
const deleteArticle = async (req, res, next) => {
  try {
    const { loggedUser } = req;
    if (!loggedUser) throw new UnauthorizedError();

    const { slug } = req.params;
    const article = await findArticleWithIncludes(slug);
    if (!article) throw new NotFoundError("Article");

    if (loggedUser.id !== article.author.id) {
      throw new ForbiddenError("article");
    }

    await db.delete(articles).where(eq(articles.id, article.id));

    res.json({ message: { body: ["Article deleted successfully"] } });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  allArticles,
  createArticle,
  singleArticle,
  updateArticle,
  deleteArticle,
  articlesFeed,
  // used by the favourites controller
  getTagList,
};
