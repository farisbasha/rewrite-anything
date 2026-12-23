# Example

The proof folder [examples/api-express4-to-express5/](../../../examples/api-express4-to-express5/): the rig that builds the
original (node-express-boilerplate, Express 4.17.1, MongoDB) from its pinned commit, the corpus, the planted defects and the
Express 5 port in `port/`. Licence: see [LICENSE.md](LICENSE.md).

A good second application for this pack: typicode/json-server 0.17.4 (MIT), the last Express 4 release, which deletes and adds
`req.query` keys in its routers and rewrites `req.url` for nested routes (`request.01` in depth).
