const express = require("express");
const router = express.Router();
const { db, tags } = require("../db");
const { appendTagList } = require("../helper/helpers");

// All Tags
router.get("/", async (req, res, next) => {
  try {
    // Tag.findAll(): no ORDER BY
    const tagList = await db.select({ name: tags.name }).from(tags);

    const tags_ = appendTagList(tagList);

    res.json({ tags: tags_ });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
