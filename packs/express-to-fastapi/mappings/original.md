---
when: phase=plan|scaffold|port, mode=api
level: should
check: review
evidence: https://github.com/TonyMckes/conduit-realworld-example-app/blob/5e127d8569b300e0a21dc2c20ea680da4967b1aa/backend/index.js
---
# The original: what its Express setup does before and after each handler

Read in the original's source at the pinned commit; every row is a behaviour a FastAPI port has to keep and that
FastAPI does differently by default.

| id | In the original | FastAPI's default | Evidence |
|---|---|---|---|
| original.01 | `app.use(cors())` first: `Access-Control-Allow-Origin: *` on every answer, every `OPTIONS` answered with 204 | `CORSMiddleware` answers only requests that carry an `Origin` | [index.js](https://github.com/TonyMckes/conduit-realworld-example-app/blob/5e127d8569b300e0a21dc2c20ea680da4967b1aa/backend/index.js) |
| original.02 | `app.use(express.json())` before the routers: a body that is not JSON fails before routing, also on an unknown path | the body is read by the route, an unknown path never reads it | [index.js](https://github.com/TonyMckes/conduit-realworld-example-app/blob/5e127d8569b300e0a21dc2c20ea680da4967b1aa/backend/index.js) |
| original.03 | routers mounted with `app.use("/api/articles", router)`; Express matches paths without case and with an optional trailing slash | Starlette is case-sensitive and redirects `/api/tags/` with 307 | [routes/articles.js](https://github.com/TonyMckes/conduit-realworld-example-app/blob/5e127d8569b300e0a21dc2c20ea680da4967b1aa/backend/routes/articles.js) |
| original.04 | `app.get("/*any")` answers JSON `{"errors":{"body":["Not found"]}}` for GET only; other methods fall through to Express's HTML 404 | 404 `{"detail":"Not Found"}`, 405 for a known path | [index.js](https://github.com/TonyMckes/conduit-realworld-example-app/blob/5e127d8569b300e0a21dc2c20ea680da4967b1aa/backend/index.js) |
| original.05 | one error handler: the app's own errors 401, 403, 404, 422 with `{"errors":{"body":[message]}}`, every other error 500 with its `message` | 422 `{"detail":[...]}` for validation, 500 `Internal Server Error` as text | [middleware/errorHandler.js](https://github.com/TonyMckes/conduit-realworld-example-app/blob/5e127d8569b300e0a21dc2c20ea680da4967b1aa/backend/middleware/errorHandler.js), [helper/customErrors.js](https://github.com/TonyMckes/conduit-realworld-example-app/blob/5e127d8569b300e0a21dc2c20ea680da4967b1aa/backend/helper/customErrors.js) |
| original.06 | the handlers read `req.body.user` and friends as JavaScript values with no validation: a number where a string is expected reaches Sequelize | a Pydantic model refuses it with 422 | [controllers/users.js](https://github.com/TonyMckes/conduit-realworld-example-app/blob/5e127d8569b300e0a21dc2c20ea680da4967b1aa/backend/controllers/users.js) |
| original.07 | the token is `authorization.split(" ")[1]`, verified with jsonwebtoken; the user is looked up by the token's email | `HTTPBearer` wants the `Bearer` scheme and answers 403 | [middleware/authentication.js](https://github.com/TonyMckes/conduit-realworld-example-app/blob/5e127d8569b300e0a21dc2c20ea680da4967b1aa/backend/middleware/authentication.js) |
| original.08 | `sequelize.sync({ alter: true })` creates the schema at start (join tables included), not the migrations folder | Alembic or `create_all` from your own models | [index.js](https://github.com/TonyMckes/conduit-realworld-example-app/blob/5e127d8569b300e0a21dc2c20ea680da4967b1aa/backend/index.js), [models/Article.js](https://github.com/TonyMckes/conduit-realworld-example-app/blob/5e127d8569b300e0a21dc2c20ea680da4967b1aa/backend/models/Article.js) |

Calibrated: Express 5.2.1, body-parser 2.2.2, cors 2.8.6, Sequelize 6.37.8 (the original's `package.json`), against
FastAPI 0.168 and Starlette 1.10.
