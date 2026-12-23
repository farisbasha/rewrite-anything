---
when: phase=scaffold|port|fix, mode=api, area=data
level: must
check: rwa prove api
evidence: examples/api-sequelize-to-drizzle/port/db/schema.js
---
# Sequelize models to a Drizzle schema

Keep the database the original's `sync()` made: same tables, columns, keys and foreign-key actions. Sample:
`examples/api-sequelize-to-drizzle/port/db/schema.js` and `port/drizzle/0000_init.sql`; the proof compares the
`public` schema of both databases (columns, indexes, foreign keys) after every run.

| id | Sequelize | Drizzle port | Why |
|---|---|---|---|
| schema.01 | `modelName: "User"` (table `Users`), `through: "TagList"` | `pgTable("Users", ...)`, `pgTable("TagList", ...)`: the names Sequelize used, plural and case kept | Sequelize pluralises model names and quotes them; Drizzle uses the string you give. |
| schema.02 | camelCase attributes (`createdAt`, `userId`) with `underscored` off | the column name as the first argument of every column (`timestamp("createdAt", ...)`), no `casing` option | `casing: "snake_case"` or default names would create `created_at`; seeded defect `snake-case-columns`. |
| schema.03 | `DataTypes.STRING`, `TEXT`, `INTEGER` primary key with `autoIncrement` | `varchar(name, { length: 255 })`, `text`, `serial(...).primaryKey()` | STRING is `varchar(255)` in Postgres; `text` would change the schema and the length errors. |
| schema.04 | `timestamps: true` (the default) | `createdAt` and `updatedAt` as `timestamp(..., { withTimezone: true, mode: "date" }).notNull()`; `timestamps: false` models (Tag, join tables) have none | Sequelize writes `timestamp with time zone`, NOT NULL. |
| schema.05 | `belongsTo(User)` (nullable foreign key) | ON DELETE SET NULL, ON UPDATE CASCADE | Sequelize's defaults for a nullable key; when a model also has `hasMany(..., { onDelete: "CASCADE" })` on the same key, the first association set up (models load in file name order) keeps its action. |
| schema.06 | `belongsToMany(X, { through: "J" })` | a table `J` with both keys NOT NULL, a composite primary key named `J_pkey`, both foreign keys ON DELETE CASCADE ON UPDATE CASCADE | `rows deleted with their article` depends on it; seeded defect `taglist-fk-no-cascade`. |
| schema.07 | foreign keys created by `sync()` | name each with `foreignKey({ name: "<Table>_<column>_fkey", ... })` | Postgres names the original's keys `<table>_<column>_fkey`; drizzle-kit's default `<table>_<column>_<ref>_<col>_fk` is another schema. |
| schema.08 | `sequelize.sync({ alter: true })` at start | a committed migration run with Drizzle's `migrate()` at start (`port/drizzle/`) | The port must create the tables on an empty database as the original did; the migrator adds its own table in the schema `drizzle`, outside `public`. |

Calibrated: Sequelize 6.37 and Drizzle ORM 0.45.4 on Postgres 17; the schema tables matched in runs 51388913103 and
51390670055 (29 columns, 7 indexes, 9 foreign keys).
