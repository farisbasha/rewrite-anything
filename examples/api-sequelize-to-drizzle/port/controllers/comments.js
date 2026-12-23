const { eq } = require("drizzle-orm");
const {
  NotFoundError,
  UnauthorizedError,
  FieldRequiredError,
  ForbiddenError,
} = require("../helper/customErrors");
const { appendFollowers, commentJSON } = require("../helper/helpers");
const {
  db,
  articles,
  comments,
  users,
  whereEq,
  stringViolations,
} = require("../db");

/** Article.findOne({ where: { slug } }) without includes. */
const findArticle = async (slug) => {
  const [row] = await db
    .select()
    .from(articles)
    .where(whereEq(articles.slug, "slug", slug))
    .limit(1);
  return row || null;
};

//? All Comments for Article
const allComments = async (req, res, next) => {
  try {
    const { loggedUser } = req;
    const { slug } = req.params;

    const article = await findArticle(slug);
    if (!article) throw new NotFoundError("Article");

    // article.getComments({ include: author without email }): no ORDER BY, as in the original
    const rows = await db
      .select({
        comment: comments,
        author: {
          id: users.id,
          username: users.username,
          bio: users.bio,
          image: users.image,
        },
      })
      .from(comments)
      .leftJoin(users, eq(comments.userId, users.id))
      .where(eq(comments.articleId, article.id));
    const found = rows.map(({ comment, author }) => ({ ...comment, author }));

    for (const comment of found) {
      await appendFollowers(loggedUser, comment);
    }

    res.json({ comments: found.map(commentJSON) });
  } catch (error) {
    next(error);
  }
};

//* Create Comment for Article
const createComment = async (req, res, next) => {
  try {
    const { loggedUser } = req;
    if (!loggedUser) throw new UnauthorizedError();

    const { body } = req.body.comment;
    if (!body) throw new FieldRequiredError("Comment body");

    const { slug } = req.params;
    const article = await findArticle(slug);
    if (!article) throw new NotFoundError("Article");

    stringViolations([["body", body]]);
    const now = new Date();
    const [comment] = await db
      .insert(comments)
      .values({
        body: body,
        articleId: article.id,
        userId: loggedUser.id,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    delete loggedUser.token;
    comment.author = loggedUser;
    await appendFollowers(loggedUser, loggedUser);

    res.status(201).json({ comment: commentJSON(comment) });
  } catch (error) {
    next(error);
  }
};

//* Delete Comment for Article
const deleteComment = async (req, res, next) => {
  try {
    const { loggedUser } = req;
    if (!loggedUser) throw new UnauthorizedError();

    const { slug, commentId } = req.params;

    // Comment.findByPk(commentId): the id is written as a string literal, so Postgres reads or refuses it
    const [comment] = await db
      .select()
      .from(comments)
      .where(whereEq(comments.id, "id", commentId));
    if (!comment) throw new NotFoundError("Comment");

    if (loggedUser.id !== comment.userId) {
      throw new ForbiddenError("comment");
    }

    await db.delete(comments).where(eq(comments.id, comment.id));

    res.json({ message: { body: ["Comment deleted successfully"] } });
  } catch (error) {
    next(error);
  }
};

module.exports = { allComments, createComment, deleteComment };
