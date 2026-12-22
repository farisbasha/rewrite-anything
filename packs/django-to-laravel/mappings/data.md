---
when: phase=scaffold|port|fix, mode=api, area=data|query
level: must
check: G16
evidence: examples/api-django-to-laravel/port/app/Models/Article.php
---
# Django ORM to Eloquent

| id | Django | Laravel | Why |
|---|---|---|---|
| data.01 | the migrations' tables with Django's names (`accounts_user`, `articles_article` ...) and no `created_at`/`updated_at` | the same DDL in `database/schema.sql`, run at start by an artisan command (`DB::unprepared`); models with `$table` set and `$timestamps = false` | Laravel migrations would add their own `migrations` table and Eloquent its own timestamp columns; the proof's logical tables use one SQL per side. |
| data.02 | `profile.followers.add(request.user)`: the many-to-many is declared on the followed side | `belongsToMany(User::class, 'accounts_user_followers', 'from_user_id', 'to_user_id')` on the followed user | Swapped pivot keys invert every follow and the feed (planted defect `follow-direction-reversed`). |
| data.03 | `Article.save()` recomputes the slug from the title on every save; a taken slug gets `-` and 8 hex characters | `Article::slugFor` before every write with Django's `slugify` (NFKD, ASCII only, `[^\w\s-]` removed) | `Str::slug` transliterates and keeps other characters (planted defect `str-slug`, predicted missed: every corpus title is plain ASCII). |
| data.04 | `Tag.objects.get_or_create` per name, before and outside the article's `transaction.atomic()` | `Tag::firstOrCreate` per name, then `DB::transaction` for the article and its links | A failed article insert leaves its tags behind. |
| data.05 | `queryset[offset:offset + limit]`: a negative bound raises (500); an empty slice runs no query; the count runs anyway | throw for a negative bound, skip the page query when `stop <= offset`, then `->offset()->limit()` | The query builder clamps a negative offset to 0 and ignores a negative limit (`Builder::offset` uses `max(0, ...)`; planted defect `query-builder-window`). |
| data.06 | the comment retention fixture: delete stamps `deleted_at`, the manager hides stamped rows | a global scope `whereNull('deleted_at')` and a `retire()` that stamps it; never `delete()` | The row stays (planted defect `comment-hard-delete`). |
| data.07 | deleting an article: Django's collector deletes comments (soft-deleted ones too), tag links and favorites itself | the four deletes in one `DB::transaction`, the comments through `DB::table` (past the global scope) | Through the model, the scope would leave soft-deleted comments behind. |
| data.08 | `DjangoJSONEncoder`: `isoformat()`, microseconds cut to milliseconds only `if o.microsecond`, `+00:00` as `Z` | `Time::django`: UTC, `Y-m-d\TH:i:s`, `.mmm` (cut) when the microsecond is not 0, then `Z` | Carbon's JSON form writes six digits (planted defect `carbon-json-dates`); always three digits differs only on a whole second (planted defect `iso-always-millis`, predicted missed). |
| data.09 | `DateTimeField` keeps microseconds | `$dateFormat = 'Y-m-d H:i:s.uP'` on every model | Eloquent's default `Y-m-d H:i:s` writes whole seconds (planted defect `eloquent-second-dates`). |
| data.10 | psycopg's `IntegrityError` and `clean_integrity_error` | `UniqueConstraintViolationException`; the column from `Key (col)=` of the message, 409 `has already been taken` (`slug` answered as `title`) | The email's unique index comes first in the DDL, so a clash on both reports `email`. |

Calibrated: PostgreSQL 17, Django 5.2.1, Laravel 13.48 Eloquent.
