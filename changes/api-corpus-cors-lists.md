---
type: change
---
Shared RealWorld corpora: the edge corpus (`examples/corpora/realworld-edges.api.json`) adds CORS preflight requests (OPTIONS with `Origin` and `Access-Control-Request-Method`) and a simple cross-origin GET; a new list corpus (`examples/corpora/realworld-lists.api.json`) has an author with 21 articles listed by author, tag, feed and unfiltered without a limit and with the offset at the default page boundary, and three comments listed in order. Every RealWorld proof that replays the edge corpus also replays the list corpus, except fastapi-to-axum; express-to-hono now replays both.
