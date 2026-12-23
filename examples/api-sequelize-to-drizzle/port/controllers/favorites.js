const { and, eq, inArray } = require("drizzle-orm");
const { UnauthorizedError, NotFoundError } = require("../helper/customErrors");
const {
  appendFollowers,
  appendFavorites,
  appendTagList,
  articleJSON,
} = require("../helper/helpers");
const { db, favorites } = require("../db");
const { findArticleWithIncludes } = require("../db/articles");

//*  Favorite/Unfavorite Article
const favoriteToggler = async (req, res, next) => {
  try {
    const { loggedUser } = req;
    if (!loggedUser) throw new UnauthorizedError();

    const { slug } = req.params;

    // the include of this route: tagList, and the author's username, bio and image
    const article = await findArticleWithIncludes(slug, true);
    if (!article) throw new NotFoundError("Article");

    if (req.method === "POST") {
      // article.addUser(loggedUser): look for the pair first, insert it when missing
      const found = await db
        .select()
        .from(favorites)
        .where(
          and(
            eq(favorites.articleId, article.id),
            inArray(favorites.userId, [loggedUser.id]),
          ),
        );
      if (!found.length)
        await db
          .insert(favorites)
          .values({ articleId: article.id, userId: loggedUser.id })
          .returning();
    }
    if (req.method === "DELETE")
      // article.removeUser(loggedUser)
      await db
        .delete(favorites)
        .where(
          and(
            eq(favorites.articleId, article.id),
            inArray(favorites.userId, [loggedUser.id]),
          ),
        );

    appendTagList(article.tagList, article);
    await appendFollowers(loggedUser, article);
    await appendFavorites(loggedUser, article);

    res.json({ article: articleJSON(article) });
  } catch (error) {
    next(error);
  }
};

module.exports = { favoriteToggler };
