---
when: phase=port|fix, mode=api, area=effects
level: must
check: G16
evidence: examples/api-django-to-laravel/port/app/Support/Effects.php
---
# Mail and webhooks

| id | Django | Laravel | Why |
|---|---|---|---|
| effects.01 | `send_mail` and `urlopen` inside the request, after the write | call them in the view after the write, never queued; a failure is the HTML 500 page with the row already stored | No transaction covers the side effect; a queued mail would arrive after the request (or never, without a worker). |
| effects.02 | `send_mail` through Django's SMTP backend without `EMAIL_USE_TLS` or a login | `Mail::raw` on the `smtp` mailer with `auto_tls => false` (Laravel 13.48 `MailManager::createSmtpTransport` passes it to Symfony's `Dsn`); the sender from `MAIL_FROM` | Symfony's transport starts TLS whenever the server offers it unless told not to. The sink compares subject, recipients, sender and the text with whitespace collapsed. |
| effects.03 | `comment_posted` skips the article's author commenting on their own article | the same check, ids compared as ints | Planted defect `mail-to-own-comment`. |
| effects.04 | `article_published` POSTs JSON (`event`, `slug`, `title`, `author`) when `WEBHOOK_URL` is set; `urlopen` raises on an answer that is not 2xx | `Http::timeout(3)->asJson()->post(...)->throw()` | Laravel's client returns a 4xx or 5xx answer without throwing (planted defect `webhook-no-throw`, predicted missed: the sink always answers 200). |

Calibrated: the side-effect patch of `examples/api-django-to-laravel/django-patches`, Laravel 13.48.
