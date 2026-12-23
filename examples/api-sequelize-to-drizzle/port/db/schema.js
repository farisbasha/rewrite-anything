// The tables `sequelize.sync()` made from the original's four models and three belongsToMany join tables, written as
// Drizzle tables. Names stay as Sequelize chose them: plural table names, camelCase columns, the join tables "TagList",
// "Favorites" and "Followers" with composite primary keys. The migration in ../drizzle creates the same tables.
const {
  pgTable,
  serial,
  varchar,
  text,
  integer,
  timestamp,
  primaryKey,
  foreignKey,
} = require("drizzle-orm/pg-core");

// Foreign keys carry the names Postgres gave the original's (`<table>_<column>_fkey`); drizzle-kit's default names
// (`<table>_<column>_<ref>_<col>_fk`) would differ from the original's schema.
const fk = (name, columns, foreignColumns, actions) =>
  foreignKey({ name, columns, foreignColumns }).onDelete(actions[0]).onUpdate(actions[1]);

// Sequelize stamps rows with a JavaScript Date (millisecond precision); the port passes its own Date too, never now().
const stamp = (name) =>
  timestamp(name, { withTimezone: true, mode: "date" }).notNull();

const users = pgTable("Users", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }),
  username: varchar("username", { length: 255 }),
  bio: text("bio"),
  image: text("image"),
  password: varchar("password", { length: 255 }),
  createdAt: stamp("createdAt"),
  updatedAt: stamp("updatedAt"),
});

const articles = pgTable("Articles", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 255 }),
  title: varchar("title", { length: 255 }),
  description: text("description"),
  body: text("body"),
  createdAt: stamp("createdAt"),
  updatedAt: stamp("updatedAt"),
  // belongsTo(User, { as: "author" }): nullable, ON DELETE SET NULL ON UPDATE CASCADE (below)
  userId: integer("userId"),
}, (t) => [fk("Articles_userId_fkey", [t.userId], [users.id], ["set null", "cascade"])]);

const comments = pgTable("Comments", {
  id: serial("id").primaryKey(),
  body: text("body"),
  createdAt: stamp("createdAt"),
  updatedAt: stamp("updatedAt"),
  articleId: integer("articleId"),
  userId: integer("userId"),
}, (t) => [
  fk("Comments_articleId_fkey", [t.articleId], [articles.id], ["cascade", "cascade"]),
  fk("Comments_userId_fkey", [t.userId], [users.id], ["set null", "cascade"]),
]);

const tags = pgTable("Tags", {
  name: varchar("name", { length: 255 }).primaryKey(),
});

const tagList = pgTable(
  "TagList",
  {
    articleId: integer("articleId")
      .notNull()
      ,
    tagName: varchar("tagName", { length: 255 })
      .notNull()
      ,
  },
  (t) => [
    primaryKey({ columns: [t.articleId, t.tagName] }),
    fk("TagList_articleId_fkey", [t.articleId], [articles.id], ["cascade", "cascade"]),
    fk("TagList_tagName_fkey", [t.tagName], [tags.name], ["cascade", "cascade"]),
  ],
);

const favorites = pgTable(
  "Favorites",
  {
    articleId: integer("articleId")
      .notNull()
      ,
    userId: integer("userId")
      .notNull()
      ,
  },
  (t) => [
    primaryKey({ columns: [t.articleId, t.userId] }),
    fk("Favorites_articleId_fkey", [t.articleId], [articles.id], ["cascade", "cascade"]),
    fk("Favorites_userId_fkey", [t.userId], [users.id], ["cascade", "cascade"]),
  ],
);

// Followers.userId is the followed user, Followers.followerId the one who follows.
const followers = pgTable(
  "Followers",
  {
    userId: integer("userId")
      .notNull()
      ,
    followerId: integer("followerId")
      .notNull()
      ,
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.followerId] }),
    fk("Followers_userId_fkey", [t.userId], [users.id], ["cascade", "cascade"]),
    fk("Followers_followerId_fkey", [t.followerId], [users.id], ["cascade", "cascade"]),
  ],
);

module.exports = {
  users,
  articles,
  comments,
  tags,
  tagList,
  favorites,
  followers,
};
