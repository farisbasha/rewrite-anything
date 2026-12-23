var router = require('express').Router();
var Article = require('../../models/Article');

// return a list of tags
router.get('/', function (req, res, next) {
  Article.distinctTags()
    .then(function (tags) {
      return res.json({ tags: tags });
    })
    .catch(next);
});

module.exports = router;
