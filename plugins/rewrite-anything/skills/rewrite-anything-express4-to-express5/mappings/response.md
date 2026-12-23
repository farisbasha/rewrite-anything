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
| response.01 | `res.send(201, body)`, `res.send(body, 201)`, `res.json(201, obj)`, `res.json(obj, 201)`, `res.jsonp(obj, 201)` | `res.status(201).send(body)` / `.json(obj)` | The two-argument forms are gone: Express 5.3.0 answers `res.send(201, body)` with 200 and the body `201`, and `res.json(obj, 201)` with 200 and `obj` (checked). |
| response.02 | `res.send(404)` | `res.sendStatus(404)`; to send a number as a body, send a string | Express 5.3.0 answers 200 with the body `404` (checked). |
| response.03 | `res.redirect('back')`, `res.location('back')` | `res.redirect(req.get('Referrer') \|\| '/')` | The magic string is gone: Express 5.3.0 answers 302 with `Location: back` (checked with a `Referer` header). |
| response.04 | `res.redirect(url, 301)` | `res.redirect(301, url)` | Express 5.3.0 takes the URL as the status and answers 500 `Invalid status code: "/a"` (checked). |
| response.05 | `res.status('201')` (a string, as read from a config or a header) | `res.status(Number(code))`, an integer from 100 to 999 | Express 4 sent 201; Express 5.3.0 throws `Invalid status code: "201". Status code must be an integer.`, a 500 (checked). |
| response.06 | `res.sendfile(path)`; `res.sendFile(p, { hidden, from })`; `express.static` serving dotfiles | `res.sendFile(path, { dotfiles, root })`; `express.static(dir, { dotfiles: 'allow' })` for `.well-known` | `sendfile` is removed, `hidden`/`from` are ignored, and `dotfiles` now defaults to `ignore` (a hidden directory answers 404). |
| response.07 | `res.clearCookie(name, { maxAge, expires })` | `res.clearCookie(name, opts)` without them | Express 5 ignores `maxAge` and `expires` there. |
| response.08 | `res.vary()` without a field | `res.vary('Accept')` | Throws without the argument. |
