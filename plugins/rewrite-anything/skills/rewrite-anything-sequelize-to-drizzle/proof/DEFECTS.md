# Planted defects

Seventeen realistic Sequelize to Drizzle porting mistakes, written and predicted in [PREREG.md](PREREG.md) before any
defect run, planted one at a time with the shared runner (`rig/mutants.json` of the proof folder) on the final port and
the full corpus. Scored from hosted run [51390621608](https://github.com/farisbasha/rewrite-anything/actions/runs/51390621608)
(workflow "API seeded defects (hosted)", `--no-probes --noise-runs 0` per defect, port and rig at commit 61c1e39b,
23 Dec 2026): **15 of 17 caught**. The unmodified port, run first, had no finding (`baseline-unmodified: clean`).

- `article-updatedat-not-bumped` was predicted missed and is missed, for the reason given.
- `tags-ordered-by-name` was predicted caught and is missed: the prediction was wrong (PREREG amendment 1).
- `timestamps-default-now` and `user-updatedat-not-bumped` are caught only by the timestamps table of the database
  comparison, `taglist-fk-no-cascade` by the article rows and the schema, `snake-case-columns` by the comment rows
  (the port's own queries then fail on the renamed columns as well).

No patch was changed after the scored run.

| Id | Defect | Where | Expected finding | Result | Why missed |
|---|---|---|---|---|---|
| `author-include-dropped` | a single article is read without its author include (the author is not loaded) | `port/controllers/articles.js` | a finding; seen: GET /api/articles/{{oslug}} anonymously: sequelize allowed (200), drizzle error (500); 16 findings | caught |  |
| `email-exclude-lost` | the comment author include selects email (attributes: { exclude: ["email"] } lost) | `port/controllers/comments.js` | a finding; seen: GET /api/articles/{{slug}}/comments: drizzle adds field(s) `comments[0].author.email` that sequelize does not; 2 findings | caught |  |
| `serializer-lost` | user answers keep id, password and timestamps (the User toJSON override is not ported) | `port/helper/helpers.js` | a finding; seen: POST /api/users: drizzle adds field(s) `user.createdAt`, `user.id`, `user.password`, `user.updatedAt` that seq; 120 findings | caught |  |
| `tags-ordered-by-name` | an article's tags are read with ORDER BY name (Sequelize sends no ORDER BY) | `port/controllers/articles.js` | a finding | missed | Predicted caught, wrong. Without an ORDER BY, Postgres already returns this getter's join in name order (every `orm/` answer of the original lists `alpha`, `mid`, `zeta` after a create that sent `zeta`, `alpha`, `mid`), so ORDER BY name changes no answer on this data. A difference would need a plan that does not walk the Tags primary key. |
| `comments-ordered-desc` | comments are listed with ORDER BY createdAt DESC (Sequelize sends no ORDER BY) | `port/controllers/comments.js` | a finding; seen: GET /api/articles/{{oslug}}/comments: type of `comments[0].author.image`, `comments[1].author.image` differs; 2 findings | caught |  |
| `count-distinct` | articlesCount counts distinct articles instead of Sequelize's joined article-tag rows | `port/db/articles.js` | a finding; seen: GET /api/articles: value of `articlesCount` differs; 11 findings | caught |  |
| `favorite-without-lookup` | a favourite is inserted without looking for the pair first (no hasUser check, no onConflictDoNothing) | `port/controllers/favorites.js` | a finding; seen: POST /api/articles/h-llo-w-rld-{{uid}}/favorite returns 500 on drizzle; sequelize returns 200; 1 finding | caught |  |
| `drizzle-error-wrapped` | Drizzle's wrapped error reaches the error handler ("Failed query: ..." instead of the driver's message) | `port/middleware/errorHandler.js` | a finding; seen: POST /api/users/login: error body wording differs (status 500); 7 findings | caught |  |
| `where-values-bound` | WHERE values are bound as parameters instead of written inline the way Sequelize writes them | `port/db/index.js` | a finding; seen: POST /api/users/login returns 404 on drizzle; sequelize returns 500; 2 findings | caught |  |
| `limit-offset-bound` | LIMIT and OFFSET are sent as bound bigint parameters, as .limit()/.offset() would (Sequelize writes them inline: LIMIT NaN) | `port/db/articles.js` | a finding; seen: GET /api/articles: error body wording differs (status 500); 4 findings | caught |  |
| `taglist-fk-no-cascade` | the TagList foreign key to Articles has no ON DELETE CASCADE | `port/drizzle/0000_init.sql` | a finding; seen: articles: 4 row(s) stored by drizzle that sequelize does not store; 44 findings | caught |  |
| `snake-case-columns` | the migration names the Comments timestamps in snake_case (created_at, updated_at), as a casing: "snake_case" schema generates | `port/drizzle/0000_init.sql` | a finding; seen: comments: 1 row(s) stored by sequelize are not stored by drizzle after the same requests; 18 findings | caught |  |
| `timestamps-default-now` | a new user's createdAt and updatedAt are written by Postgres now() (microseconds) instead of a JavaScript Date | `port/controllers/users.js` | a finding; seen: timestamps.sub_ms: stored value differs for 1 row(s), e.g. {tbl=Users}: "0" vs "25"; 1 finding | caught |  |
| `user-updatedat-not-bumped` | updating a user does not bump updatedAt (Drizzle has no automatic timestamps) | `port/controllers/user.js` | a finding; seen: timestamps.updated: stored value differs for 1 row(s), e.g. {tbl=Users}: "5" vs "0"; 1 finding | caught |  |
| `article-updatedat-not-bumped` | updating an article does not bump updatedAt in the row (the answer still shows a new one) | `port/controllers/articles.js` | none (predicted miss) | missed | Predicted missed. Timestamps are masked to their shape in answers, the in-memory value the answer shows is still new, and the timestamps table has no Articles row (PREREG: the unawaited setAuthor makes an article's updatedAt equal to or a few ms after createdAt). |
| `rollback-on-tag-failure` | a failed tag loop deletes the article it just inserted (a transaction the original does not have) | `port/controllers/articles.js` | a finding; seen: POST /api/articles returns 500 on drizzle; sequelize returns 422; 4 findings | caught |  |
| `slug-not-recomputed` | an update with a new title keeps the old slug | `port/controllers/articles.js` | a finding; seen: GET /api/articles/{{oslug}} returns 200 on drizzle; sequelize returns 404; 3 findings | caught |  |

How it ran: hosted run 51390621608, `node scripts/api-proof/mutants.mjs examples/api-sequelize-to-drizzle --rwa-args
"--no-probes --noise-runs 0"` on a GitHub-hosted ubuntu runner, 23 Dec 2026.
