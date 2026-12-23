---
when: phase=port|fix, mode=api
level: must
check: rwa prove api
evidence: https://expressjs.com/en/guide/migrating-5.html
---
# Express 4 to Express 5: the response object

The removed signatures do not throw: Express 5 sends the number as the body, so the status silently becomes 200.

| id | Express 4 | Express 5 | Why |
|---|---|---|---|
| response.01 | `res.send(201, body)`, `res.send(body, 201)`, `res.json(201, obj)`, `res.json(obj, 201)`, `res.jsonp(obj, 201)` | `res.status(201).send(body)` / `.json(obj)` | The two-argument forms are gone: Express 5.3 answers `res.send(201, body)` with 200 and the body `201` (checked on express 5.3.0). |
| response.02 | `res.send(404)` | `res.sendStatus(404)`; to send a number as a body, send a string | A number is sent as the body with 200. |
| response.03 | `res.redirect('back')`, `res.location('back')` | `res.redirect(req.get('Referrer') \|\| '/')` | The magic string is gone: the browser is sent to the literal path `back`. |
| response.04 | `res.redirect(url, 301)` | `res.redirect(301, url)` | Argument order. |
| response.05 | `res.status(code)` with any value | an integer from 100 to 999 | Anything else throws, so a computed status (`err.status` undefined, a string) turns into a 500 from the error handler's own failure. |
| response.06 | `res.sendfile(path)`; `res.sendFile(p, { hidden, from })`; `express.static` serving dotfiles | `res.sendFile(path, { dotfiles, root })`; `express.static(dir, { dotfiles: 'allow' })` for `.well-known` | `sendfile` is removed, `hidden`/`from` are ignored, and `dotfiles` now defaults to `ignore` (a hidden directory answers 404). |
| response.07 | `res.clearCookie(name, { maxAge, expires })` | `res.clearCookie(name, opts)` without them | Express 5 ignores `maxAge` and `expires` there. |
| response.08 | `res.vary()` without a field | `res.vary('Accept')` | Throws without the argument. |
