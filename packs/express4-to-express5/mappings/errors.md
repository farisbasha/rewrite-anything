---
when: phase=port|fix, mode=api
level: should
check: rwa prove api
evidence: https://expressjs.com/en/guide/migrating-5.html
---
# Express 4 to Express 5: errors from async code

| id | Express 4 | Express 5 | Why |
|---|---|---|---|
| errors.01 | an `async` handler wrapped in a helper that calls `next(err)` (`catchAsync`, `express-async-handler`) | keep the wrapper during the upgrade; remove it later, in its own change | Express 5 forwards a rejected promise to `next(err)` itself, so the wrapper changes nothing (planted defect `catch-async-dropped`); removing it in the upgrade only makes the diff larger. |
| errors.02 | an `async` handler **without** a wrapper: a rejection is unhandled (Node 15 and later exit on it) | Express 5 answers through the error handler | This is a change of behaviour: a request that timed out before now gets the error handler's answer. Keep it, and say so in the upgrade's notes. |
| errors.03 | an `async` handler that calls `next()` and rejects later | do not call `next()` before the last `await` that can fail | Express 4 left the rejection unhandled (Node 22 exits). Express 5.3.0 calls the error handler while the next handler still runs: the error handler answers first, the next handler's `res.send` then throws `ERR_HTTP_HEADERS_SENT` (checked). |
