// models/Comment.js of the original, on Prisma.
const { Document } = require('./document');
const User = require('./User');

class Comment extends Document {
  // Requires population of author
  toJSONFor(user) {
    return {
      id: this._id,
      body: this.body,
      createdAt: this.createdAt,
      author: this.author.toProfileJSONFor(user),
    };
  }

  // article.populate({path: 'comments', populate: {path: 'author'}, options: {sort: {createdAt: 'desc'}}})
  static async findForArticle(ids) {
    if (!ids.length) return [];
    const comments = await this.findRaw({ _id: { $in: ids.map((id) => ({ $oid: id })) } }, { sort: { createdAt: -1 } });
    const authorIds = [...new Set(comments.map((c) => c.$v.author).filter(Boolean))];
    const users = authorIds.length ? await User.findRaw({ _id: { $in: authorIds.map((id) => ({ $oid: id })) } }) : [];
    const byId = new Map(users.map((u) => [u.id, u]));
    for (const c of comments) c.$populated.author = byId.get(c.$v.author) || null;
    return comments;
  }
}

Comment.delegate = 'comment';
Comment.define({
  body: { type: 'String' },
  author: { type: 'ObjectId', ref: 'User', internal: true },
  article: { type: 'ObjectId', ref: 'Article', internal: true },
  createdAt: { type: 'Date' },
  updatedAt: { type: 'Date' },
});

module.exports = Comment;
