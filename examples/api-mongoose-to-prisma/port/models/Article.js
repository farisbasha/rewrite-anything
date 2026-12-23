// models/Article.js of the original, on Prisma.
const slug = require('slug');
const { Document, fromEJSON, prisma } = require('./document');
const User = require('./User');

class Article extends Document {
  slugify() {
    this.slug = `${slug(this.title)}-${((Math.random() * 36 ** 6) | 0).toString(36)}`;
  }

  updateFavoriteCount() {
    return User.countFavoriting(this._id).then((count) => {
      this.favoritesCount = count;
      return this.save();
    });
  }

  toJSONFor(user) {
    return {
      slug: this.slug,
      title: this.title,
      description: this.description,
      body: this.body,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      tagList: this.tagList,
      favorited: user ? user.isFavorite(this._id) : false,
      favoritesCount: this.favoritesCount,
      author: this.author.toProfileJSONFor(user),
    };
  }

  // .populate('author'): one query for all authors of the list
  static async populateAuthors(articles) {
    const ids = [...new Set(articles.map((a) => a.$v.author).filter(Boolean))];
    const users = ids.length ? await User.findRaw({ _id: { $in: ids.map((id) => ({ $oid: id })) } }) : [];
    const byId = new Map(users.map((u) => [u.id, u]));
    for (const a of articles) {
      const u = byId.get(a.$v.author);
      a.$populated.author = u || null;
    }
    return articles;
  }

  static async findOneBySlug(value) {
    const a = await this.findOneRaw({ slug: String(value) });
    if (a) await this.populateAuthors([a]);
    return a;
  }

  // Article.find(filter).limit(limit).skip(skip)[.sort({createdAt: 'desc'})].populate('author'): the limit and skip
  // values are already the ones the MongoDB 3.4 find command used (routes/api/articles.js, findWindow)
  static async findPage(filter, window, sort) {
    const options = {};
    if (sort) options.sort = sort;
    if (window.skip) options.skip = window.skip;
    if (window.limit) options.limit = window.limit;
    const rows = await this.findRaw(filter, options);
    return this.populateAuthors(rows);
  }

  static count(filter) {
    return prisma.article
      .aggregateRaw({ pipeline: [{ $match: filter }, { $count: 'n' }] })
      .then((r) => (r[0] ? fromEJSON(r[0]).n : 0));
  }

  // Article.find().distinct('tagList') as MongoDB 3.4 answered it: documents in natural order, each document's
  // values in BSON order (strings compared as UTF-8 bytes), a value kept the first time it is seen. Newer servers
  // return the set sorted, so the server's own distinct would reorder the list.
  static async distinctTags() {
    const rows = await prisma.article.findRaw({ filter: {}, options: { projection: { tagList: 1 } } });
    const seen = new Set();
    const out = [];
    for (const raw of rows) {
      const v = raw.tagList;
      if (v === undefined) continue;
      const vals = Array.isArray(v) ? v : [v];
      const own = [...new Set(vals.map((x) => (x === null ? null : String(x))))];
      own.sort((a, b) => {
        if (a === b) return 0;
        if (a === null) return -1;
        if (b === null) return 1;
        return Buffer.compare(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
      });
      for (const x of own) {
        const key = x === null ? '\u0000null' : `s${x}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(x);
      }
    }
    return out;
  }
}

Article.delegate = 'article';
Article.preValidate = [
  function () {
    if (!this.slug) this.slugify();
  },
];
Article.define({
  slug: { type: 'String', lowercase: true, unique: 'is already taken' },
  title: { type: 'String' },
  description: { type: 'String' },
  body: { type: 'String' },
  favoritesCount: { type: 'Number', default: () => 0 },
  comments: { array: 'ObjectId', default: () => [], internal: true },
  tagList: { array: 'String', default: () => [] },
  author: { type: 'ObjectId', ref: 'User', internal: true },
  createdAt: { type: 'Date' },
  updatedAt: { type: 'Date' },
});

module.exports = Article;
