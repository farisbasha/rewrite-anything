---
when: phase=port|fix, mode=web, area=state|data
level: should
check: review
evidence: https://pinia.vuejs.org/core-concepts/
---
# Services, $http and the interceptor

AngularJS services (one instance per app) to a Pinia store for the signed-in user and plain modules for the API calls. Written
before the port from the pinned sample ([user.service.js](https://github.com/gothinkster/angularjs-realworld-example-app/blob/08755ca543e13cb26bc7086d0596ad58567a6f78/src/js/services/user.service.js),
[auth.interceptor.js](https://github.com/gothinkster/angularjs-realworld-example-app/blob/08755ca543e13cb26bc7086d0596ad58567a6f78/src/js/config/auth.interceptor.js), [articles.service.js](https://github.com/gothinkster/angularjs-realworld-example-app/blob/08755ca543e13cb26bc7086d0596ad58567a6f78/src/js/services/articles.service.js),
[article.controller.js](https://github.com/gothinkster/angularjs-realworld-example-app/blob/08755ca543e13cb26bc7086d0596ad58567a6f78/src/js/article/article.controller.js)), Pinia (https://pinia.vuejs.org/core-concepts/) and the marked
changelog (https://github.com/markedjs/marked/releases/tag/v8.0.0: the `sanitize` option removed).

| id | AngularJS | Vue | Why |
|---|---|---|---|
| state.01 | `User` service with `current` read by templates (`show-authed`, the header) | a Pinia store (`useUserStore`) with `current` as state | Every template that read `User.current` redraws when it changes. |
| state.02 | `JWT` service over `$window.localStorage['jwtToken']` | a module with `get`, `save`, `destroy` on the same key | The key and storage stay, so a token saved by one build is read by the other. |
| state.03 | `Articles`, `Comments`, `Profile`, `Tags` services | plain modules of async functions | They hold no state. |
| http.01 | `$http({ url, method, data })` resolving to `res.data`, rejecting with `{ status, data }` for any status outside 2xx | one `request()` over `fetch` that resolves with the parsed body and throws `{ status, data }` otherwise | The controllers read `err.data.errors`. |
| http.02 | interceptor `request`: `Authorization: Token <jwt>` when the URL starts with the API address and a token is stored | the same in `request()` | Without it the feed answers 401 (defect `token-header-missing`). |
| http.03 | interceptor `responseError` on 401: `JWT.destroy()`, `$window.location.reload()` | the same in `request()`, before throwing | The visitor is signed out by a reload, not by a redirect. |
| http.04 | `$http` sends JSON with `Content-Type: application/json;charset=utf-8` only when there is a body | send the header only with a body | A GET with a content type is a CORS preflight the original does not make; the mock allows both. |
| http.05 | `marked(body, { sanitize: true })` (0.3.19): raw HTML in the markdown is escaped, not dropped | marked at its newest major with a renderer whose `html` hook escapes the text, then `v-html` | `sanitize` was removed in marked 8; the escaping keeps both the look and the safety (defect `markdown-unsanitised`). Heading `id`s of 0.3.19 (`<h1 id="article-body">`) are part of its output: keep them so the DOM is the same. |
| http.06 | `$q.defer()` in `verifyAuth` | an `async` function without a shared promise, as the original | ui-router 0.4.3 starts every resolve of a transition at once, the abstract `app` state's included, and `verifyAuth` keeps no promise: a full load of `/#/settings` with a token sends `GET /user` twice. A shared promise draws the same screen with another network trace (PORT-LOG entry 6). |
