---
when: phase=port|fix, mode=api, area=effects
level: must
check: G16
evidence: examples/api-django-to-nestjs/port/src/core/effects.ts
---
# Mail and webhooks on NestJS

| id | Django (the fixture patch) | NestJS | Why |
|---|---|---|---|
| effects.01 | mail on a follow and on a comment by someone other than the article author, sent inside the request after the write | `nodemailer` over SMTP, awaited before the answer; skip the mail when the commenter is the author | A send failure is the 500 page after the rows are written. Planted defect `mail-to-own-comment`. |
| effects.02 | a webhook on a new article: `json.dumps(payload)` POSTed with `urllib`, timeout 3 s; a non-2xx answer raises | Node's `fetch` with the same bytes and headers, awaited; follow 301 to 303 as `GET` like urllib | Not awaited, the call lands after the answer (planted defect `webhook-not-awaited`, missed: the sink waits 150 ms). |

Read at the tags: the proof folder's `django-patches/0001-side-effects.patch`, Python 3.12 `urllib.request`.
