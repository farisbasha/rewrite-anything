---
when: phase=scaffold|port|fix, mode=api, area=routing|headers|errors|auth
level: must
check: review
evidence: examples/api-express-to-fastapi/port/app/express.py
---
# Express's routing, middleware and error handler in front of FastAPI

One pure ASGI layer (`ExpressLayer`) wraps the FastAPI app and does what Express does before and after a handler; FastAPI
gets only requests a route takes, on the route's own path. "Seen in" names the request, test or planted defect that
shows each row.

| id | Express 5 | FastAPI port | Why | Seen in |
|---|---|---|---|---|
| routing.01 | routes tried in registration order, literals without case, one optional trailing slash | an ordered route table matched on `scope["raw_path"]`, then the matched route's own path handed to FastAPI | Starlette is case-sensitive and `redirect_slashes` answers 307. | `quirks/01`, `quirks/02`, `edge/41`, `edge/42`; defects `case-sensitive-routes`, `redirect-slashes` |
| routing.02 | `:param` decoded with `decodeURIComponent`; a bad escape or bytes that are not UTF-8: 500 "Failed to decode param '...'" | decode the raw segment yourself; `urllib.parse.unquote` keeps a bad escape and replaces bad bytes | uvicorn's `scope["path"]` is already decoded: `%2F` is a `/` there. | `quirks/08`, `edge/45`; `test_match_and_decode` |
| routing.03 | a route's parameters are decoded as soon as its path matches, before the method is checked, and `app.get("/*any")` decodes its splat for every method | collect the first decode error over all routes whose path matches, then the catch-all's segments; answer 500 with it | `DELETE /api/profiles/%E0%A4%A` and `POST /foo/%E0%A4%A` are 500, not the HTML 404. | port log entry 6 |
| routing.04 | `app.get("/*any")` answers GET and HEAD with the JSON 404; other methods get finalhandler's HTML "Cannot METHOD /path" (escaped with `encodeurl`) with `Content-Security-Policy` and `X-Content-Type-Options` | both answers from the layer; a known path with another method is the HTML 404 too | Starlette answers 405 with `Allow`. | probes `unknown-route`, `method-unsupported`; defects `html-404-as-json`, `starlette-405` |
| routing.05 | HEAD runs the GET route | hand FastAPI a GET, send the answer without its body | `APIRoute` adds no HEAD. | `quirks/21`, `edge/52` |
| routing.06 | `cors()` first: `Access-Control-Allow-Origin: *` on every answer; every OPTIONS is a 204 with the method list, `Vary: Access-Control-Request-Headers` and the requested headers echoed | set them in the layer | `CORSMiddleware` adds nothing to a request without `Origin` and does not answer an OPTIONS without one. | `cors/*`, `quirks/16`; defect `starlette-cors-middleware` |
| routing.07 | `express.json()` before routing: a bad body is a 500 even on an unknown route | read and parse the body in the layer, replay it to FastAPI | | probes `body-bad-json` |
| routing.08 | `res.send` sets a weak ETag (`W/"<len hex>-<sha1 base64, 27>"`) and answers 304 to a matching `If-None-Match` | the same in the layer | Not compared by the judge; a client's cache acts on it. Equal to the original's tag for the same body. | `curl` on both sides, port log entry 10 |
| errors.01 | one error handler: the app's own errors with their status and `{"errors":{"body":[msg]}}`, every other error 500 with `error.message` | a route class (`ExpressRoute`) whose handler catches every error and answers the same | `@app.exception_handler(Exception)` answers from Starlette's outermost middleware, past the layer that adds the CORS header. | defect `http-exception-detail`; port log entry 9 |
| errors.02 | no request validation | no Pydantic model for a body or query; read `request.state.express` | FastAPI answers 422 `{"detail": [...]}` before the handler runs. | `edge/03` to `edge/08`; defect `pydantic-register-body` |
| auth.01 | `authorization.split(" ")[1]`, any scheme; an empty header is anonymous | a dependency doing the same; no `HTTPBearer` | `HTTPBearer` wants `Bearer` and answers 403. | `quirks/19`, `quirks/20`, `edge/48` |
| auth.02 | `jwt.verify` (jsonwebtoken 9): "jwt malformed", "invalid token", "invalid signature", "invalid algorithm", "jwt signature is required"; a payload that is not JSON under `typ: JWT` throws V8's `JSON.parse` text | `app/jsonwebtoken.py` with the same checks in the same order | PyJWT has other texts and another order. | `tests/test_libs.py` (25 tokens through the original's jsonwebtoken); port log entry 5 |

Calibrated: Express 5.2.1, router 2, cors 2.8.6, body-parser 2.2.2, jsonwebtoken 9.0.3 against FastAPI 0.168, Starlette
1.10, uvicorn 0.58 (h11).
