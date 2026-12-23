// routes/api/articles.js of the original. Same routes, statuses and control flow; the Mongoose queries became Prisma
// calls through models/. Where the original left a promise chain without .catch (Mongoose 4 promises swallowed the
// error and the request stayed open), the port keeps the request open too instead of letting Node 22 exit on an
// unhandled rejection: see `leaveOpen`.
var router = require('express').Router();
var Article = require('../../models/Article');
var Comment = require('../../models/Comment');
var User = require('../../models/User');
var { castObjectId, castString } = require('../../models/schema');
var auth = require('../auth');

function leaveOpen() {}

// What the MongoDB 3.4 find command made of `.limit(Number(limit)).skip(Number(offset))` sent by the 2.1 driver:
// NaN counts as 0 (no limit, no skip), fractions are cut toward zero, a negative limit is its absolute value (the
// driver turns it into a single batch), a negative skip is refused by the server.
function findWindow(limit, offset) {
  var l = Math.trunc(Number(limit)) || 0;
  var s = Math.trunc(Number(offset)) || 0;
  if (s < 0) {
    var err = new Error('Skip value must be non-negative, but received: ' + s);
    err.name = 'MongoError';
    throw err;
  }
  return { limit: Math.abs(l), skip: s };
}

// Preload article objects on routes with ':article'
router.param('article', function (req, res, next, slug) {
  Article.findOneBySlug(slug)
    .then(function (article) {
      if (!article) {
        return res.sendStatus(404);
      }

      req.article = article;

      return next();
    })
    .catch(next);
});

router.param('comment', function (req, res, next, id) {
  Promise.resolve()
    .then(function () {
      return Comment.findById(castObjectId(id, '_id'));
    })
    .then(function (comment) {
      if (!comment) {
        return res.sendStatus(404);
      }

      req.comment = comment;

      return next();
    })
    .catch(next);
});

router.get('/', auth.optional, function (req, res, next) {
  var query = {};
  var limit = 20;
  var offset = 0;

  if (typeof req.query.limit !== 'undefined') {
    limit = req.query.limit;
  }

  if (typeof req.query.offset !== 'undefined') {
    offset = req.query.offset;
  }

  Promise.resolve()
    .then(function () {
      if (typeof req.query.tag !== 'undefined') {
        // {tagList: {$in: [tag]}}: Mongoose casts each $in value to String (an array becomes "a,b")
        query.tagList = { $in: [castString(req.query.tag, 'tagList')] };
      }
      return Promise.all([
        req.query.author ? User.findOneBy('username', req.query.author) : null,
        req.query.favorited ? User.findOneBy('username', req.query.favorited) : null,
      ]);
    })
    .then(function (results) {
      var author = results[0];
      var favoriter = results[1];

      if (author) {
        query.author = { $oid: author._id };
      }

      if (favoriter) {
        query._id = {
          $in: favoriter.favorites.map(function (id) {
            return { $oid: id };
          }),
        };
      } else if (req.query.favorited) {
        query._id = { $in: [] };
      }

      return Promise.all([
        Promise.resolve().then(function () {
          return Article.findPage(query, findWindow(limit, offset), { createdAt: -1 });
        }),
        Article.count(query),
        req.payload ? User.findById(req.payload.id) : null,
      ]).then(function (results) {
        var articles = results[0];
        var articlesCount = results[1];
        var user = results[2];

        return res.json({
          articles: articles.map(function (article) {
            return article.toJSONFor(user);
          }),
          articlesCount: articlesCount,
        });
      });
    })
    .catch(next);
});

router.get('/feed', auth.required, function (req, res, next) {
  var limit = 20;
  var offset = 0;

  if (typeof req.query.limit !== 'undefined') {
    limit = req.query.limit;
  }

  if (typeof req.query.offset !== 'undefined') {
    offset = req.query.offset;
  }

  User.findById(req.payload.id)
    .then(function (user) {
      if (!user) {
        return res.sendStatus(401);
      }

      var filter = {
        author: {
          $in: user.following.map(function (id) {
            return { $oid: id };
          }),
        },
      };

      // no sort in the original: MongoDB's natural order
      Promise.all([
        Promise.resolve().then(function () {
          return Article.findPage(filter, findWindow(limit, offset));
        }),
        Article.count(filter),
      ])
        .then(function (results) {
          var articles = results[0];
          var articlesCount = results[1];

          return res.json({
            articles: articles.map(function (article) {
              return article.toJSONFor(user);
            }),
            articlesCount: articlesCount,
          });
        })
        .catch(next);
    })
    .catch(leaveOpen);
});

router.post('/', auth.required, function (req, res, next) {
  User.findById(req.payload.id)
    .then(function (user) {
      if (!user) {
        return res.sendStatus(401);
      }

      var article = new Article(req.body.article, true);

      article.author = user;

      return article.save().then(function () {
        return res.json({ article: article.toJSONFor(user) });
      });
    })
    .catch(next);
});

// return a article
router.get('/:article', auth.optional, function (req, res, next) {
  Promise.all([req.payload ? User.findById(req.payload.id) : null, Article.populateAuthors([req.article])])
    .then(function (results) {
      var user = results[0];

      return res.json({ article: req.article.toJSONFor(user) });
    })
    .catch(next);
});

// update article
router.put('/:article', auth.required, function (req, res, next) {
  User.findById(req.payload.id)
    .then(function (user) {
      if (req.article.author._id.toString() === req.payload.id.toString()) {
        if (typeof req.body.article.title !== 'undefined') {
          req.article.title = req.body.article.title;
        }

        if (typeof req.body.article.description !== 'undefined') {
          req.article.description = req.body.article.description;
        }

        if (typeof req.body.article.body !== 'undefined') {
          req.article.body = req.body.article.body;
        }

        if (typeof req.body.article.tagList !== 'undefined') {
          req.article.tagList = req.body.article.tagList;
        }

        req.article
          .save()
          .then(function (article) {
            return res.json({ article: article.toJSONFor(user) });
          })
          .catch(next);
      } else {
        return res.sendStatus(403);
      }
    })
    .catch(leaveOpen);
});

// delete article
router.delete('/:article', auth.required, function (req, res, next) {
  User.findById(req.payload.id)
    .then(function (user) {
      if (!user) {
        return res.sendStatus(401);
      }

      if (req.article.author._id.toString() === req.payload.id.toString()) {
        return req.article.remove().then(function () {
          return res.sendStatus(204);
        });
      } else {
        return res.sendStatus(403);
      }
    })
    .catch(next);
});

// Favorite an article
router.post('/:article/favorite', auth.required, function (req, res, next) {
  var articleId = req.article._id;

  User.findById(req.payload.id)
    .then(function (user) {
      if (!user) {
        return res.sendStatus(401);
      }

      return user.favorite(articleId).then(function () {
        return req.article.updateFavoriteCount().then(function (article) {
          return res.json({ article: article.toJSONFor(user) });
        });
      });
    })
    .catch(next);
});

// Unfavorite an article
router.delete('/:article/favorite', auth.required, function (req, res, next) {
  var articleId = req.article._id;

  User.findById(req.payload.id)
    .then(function (user) {
      if (!user) {
        return res.sendStatus(401);
      }

      return user.unfavorite(articleId).then(function () {
        return req.article.updateFavoriteCount().then(function (article) {
          return res.json({ article: article.toJSONFor(user) });
        });
      });
    })
    .catch(next);
});

// return an article's comments
router.get('/:article/comments', auth.optional, function (req, res, next) {
  Promise.resolve(req.payload ? User.findById(req.payload.id) : null)
    .then(function (user) {
      return Comment.findForArticle(req.article.comments).then(function (comments) {
        return res.json({
          comments: comments.map(function (comment) {
            return comment.toJSONFor(user);
          }),
        });
      });
    })
    .catch(next);
});

// create a new comment
router.post('/:article/comments', auth.required, function (req, res, next) {
  User.findById(req.payload.id)
    .then(function (user) {
      if (!user) {
        return res.sendStatus(401);
      }

      var comment = new Comment(req.body.comment, true);
      comment.article = req.article;
      comment.author = user;

      return comment.save().then(function () {
        req.article.comments.push(comment._id);

        return req.article.save().then(function () {
          res.json({ comment: comment.toJSONFor(user) });
        });
      });
    })
    .catch(next);
});

router.delete('/:article/comments/:comment', auth.required, function (req, res, next) {
  if (req.comment.author.toString() === req.payload.id.toString()) {
    var commentId = req.comment._id;
    req.article.comments = req.article.comments.filter(function (id) {
      return id !== commentId;
    });
    // the original started the comment delete without waiting for it (`.then(promise)` ignores a non-function) and
    // answered after the article save alone
    req.comment.remove().catch(leaveOpen);
    req.article
      .save()
      .then(function () {
        res.sendStatus(204);
      })
      .catch(leaveOpen);
  } else {
    res.sendStatus(403);
  }
});

module.exports = router;
