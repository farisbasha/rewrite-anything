# Planted defects

Fifteen realistic Mongoose to Prisma porting mistakes, written and predicted in [PREREG.md](PREREG.md) before any defect
run, planted one at a time with the shared runner (`rig/mutants.json` of the proof folder) on the final port and the
167-request corpus. Scored from hosted run [51354520606](https://github.com/farisbasha/rewrite-anything/actions/runs/51354520606) (workflow "API seeded defects (hosted)",
`--no-probes --noise-runs 0` per defect, port and rig at commit 9b3c7cd8, 23 Dec 2026): **12 of 15 caught**. The
unmodified port, run first, had no finding.

- `updated-at-not-refreshed` and `comment-id-upper-case` were predicted missed and are missed, for the reasons given.
- `created-at-whole-seconds` was predicted missed and is caught: the prediction was wrong.
- `negative-limit-passed` was predicted caught and is missed: the patch planted was not the predicted defect (row below).

No patch was changed after the scored run.

| Id | Defect | Where | Expected finding | Result | Why missed |
|---|---|---|---|---|---|
| `populate-dropped` | lists return articles without loading their authors (`populate('author')` dropped) | `port/models/Article.js` | a finding; seen: GET /api/articles anonymously: mongoose allowed (200), prisma error (500); 38 findings | caught |  |
| `default-lost` | `favoritesCount` loses its default of 0 | `port/models/Article.js` | a finding; seen: POST /api/articles: prisma omits field(s) `article.favoritesCount`; 41 findings | caught |  |
| `absent-becomes-null` | a field the document does not have is read as `null`, as Prisma's typed client returns it | `port/models/document.js` | a finding; seen: POST /api/articles: prisma adds field(s) `article.author.bio`; 50 findings | caught |  |
| `unique-check-dropped` | the unique-validator's count is gone; the unique index answers (Prisma P2002) | `port/models/document.js` | a finding; seen: POST /api/articles returns 500 on prisma; mongoose returns 422; 4 findings | caught |  |
| `unique-message-no-full-stop` | the username taken message loses its full stop | `port/models/User.js` | a finding; seen: POST /api/users: error body wording differs (status 422); 2 findings | caught |  |
| `lowercase-dropped` | `username` keeps its case (`lowercase` setter not ported) | `port/models/User.js` | a finding; seen: POST /api/articles: value of `article.author.username` differs; 30 findings | caught |  |
| `password-update-ignored` | PUT /api/user ignores a new password (`setPassword` not called) | `port/routes/api/users.js` | a finding; seen: POST /api/users/login returns 422 on prisma; mongoose returns 200; 2 findings | caught |  |
| `slug-no-suffix` | the pre-validate slug has no random suffix | `port/models/Article.js` | a finding; seen: POST /api/articles returns 422 on prisma; mongoose returns 200; 67 findings | caught |  |
| `list-oldest-first` | the article list sorted by `createdAt` ascending | `port/routes/api/articles.js` | a finding; seen: GET /api/articles: fields of `articles[1]` and later differ; 87 findings | caught |  |
| `negative-limit-passed` | a negative `limit` reaches the query as it is, without the absolute value the port takes | `port/routes/api/articles.js` | no finding (predicted caught) | missed | The prediction was for Prisma's `take: -2`, which reads from the end. The port reads lists with `findRaw`, and the patch passed `limit: -2` to it: MongoDB 8.0 returned the same two documents as the original's driver (a negative limit means its absolute value in one batch). In the run, `lists/14` (`limit=-2`) answered 200 with 2 of 9 articles on both sides. The planted change did not change behaviour, so this row says nothing about `take` (PREREG amendment 1). |
| `tags-server-distinct` | tags from the new server's `distinct` command (sorted) instead of MongoDB 3.4's order | `port/models/Article.js` | a finding; seen: GET /api/tags: value of `tags[0]` to `tags[4]` differs; 3 findings | caught |  |
| `hang-becomes-500` | the update the original leaves hanging answers through the error handler | `port/routes/api/articles.js` | a finding; seen: PUT /api/articles/{{a2}}: mongoose gave no response; 1 finding | caught |  |
| `updated-at-not-refreshed` | `updatedAt` not refreshed by a save after the insert | `port/models/document.js` | no finding (predicted) | missed | Timestamps are masked to their shape: a stale `updatedAt` has the same shape as a fresh one, and no request orders by `updatedAt`. |
| `comment-id-upper-case` | comment ids sent as upper-case hex | `port/models/Comment.js` | no finding (predicted) | missed | Values under an `id` key are masked; the upper-case id is captured per side and the port's ObjectId cast accepts it back. |
| `created-at-whole-seconds` | `createdAt` cut to whole seconds | `port/models/document.js` | a finding; seen: GET /api/articles/{{a1}}/comments: fields of `comments[2]` differ; 98 findings | caught | Predicted missed, caught: the prediction was wrong. Articles and comments created within the same second tie on `createdAt` once it has whole seconds, so lists sorted by `createdAt` desc come back in another order: 88 of the 98 findings are on `GET /api/articles` lists, 10 on comment lists. |

How it ran: `gh workflow run api-mutants.yml --ref pack/mongoose-to-prisma -f pair=api-mongoose-to-prisma`, hosted run
[51354520606](https://github.com/farisbasha/rewrite-anything/actions/runs/51354520606), which runs `node scripts/api-proof/mutants.mjs examples/api-mongoose-to-prisma` on a GitHub-hosted
ubuntu runner. The run ends with exit code 2 because two results differ from the predictions; the table keeps both.
