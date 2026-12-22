<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Facades\DB;

/**
 * `articles.Article` on Django's table: `created` and `updated` written by the port with microseconds (Laravel's default
 * `$dateFormat` would write whole seconds), never Eloquent's `created_at`/`updated_at` (data.*).
 */
class Article extends Model
{
    protected $table = 'articles_article';

    public $timestamps = false;

    protected $dateFormat = 'Y-m-d H:i:s.uP';

    protected $guarded = [];

    protected $casts = ['created' => 'datetime', 'updated' => 'datetime'];

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    public function tags(): BelongsToMany
    {
        return $this->belongsToMany(Tag::class, 'articles_article_tags', 'article_id', 'tag_id');
    }

    public function favorites(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'articles_article_favorites', 'article_id', 'user_id');
    }

    /**
     * `Article.objects.with_favorites(user)`: `num_favorites` (Count of favorites) and `is_favorite` (Exists for the user,
     * a constant false for an anonymous one) as select columns.
     */
    public function scopeWithFavorites(Builder $q, ?User $user): Builder
    {
        $q->select('articles_article.*')
            ->selectRaw('(select count(*) from articles_article_favorites f where f.article_id = articles_article.id) as num_favorites');
        if ($user === null) {
            $q->selectRaw('false as is_favorite');
        } else {
            $q->selectRaw('exists (select 1 from articles_article_favorites f where f.article_id = articles_article.id and f.user_id = ?) as is_favorite', [$user->id]);
        }

        return $q;
    }

    /**
     * `Article.save()`: the slug is recomputed from the title on every save, and a slug another article has gets `-` and
     * 8 hex digits (data.03).
     */
    public static function slugFor(string $title, int $self): string
    {
        $slug = \App\Support\Text::slugify($title);
        if (DB::table('articles_article')->where('slug', $slug)->where('id', '<>', $self)->exists()) {
            $slug .= '-'.\App\Support\Text::slugSuffix();
        }

        return $slug;
    }
}
