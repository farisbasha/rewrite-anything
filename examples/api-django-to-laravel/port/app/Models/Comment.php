<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * `comments.Comment` with the fixture's retention patch: `LiveCommentManager` hides rows with `deleted_at` (a global
 * scope here), and deleting stamps `deleted_at` instead of removing the row (data.06). Not Laravel's `SoftDeletes`: its
 * column is the same, but it also changes what `delete()` returns and touches `updated_at`.
 */
class Comment extends Model
{
    protected $table = 'comments_comment';

    public $timestamps = false;

    protected $dateFormat = 'Y-m-d H:i:s.uP';

    protected $guarded = [];

    protected $casts = ['created' => 'datetime', 'updated' => 'datetime', 'deleted_at' => 'datetime'];

    protected static function booted(): void
    {
        static::addGlobalScope('live', fn (Builder $q) => $q->whereNull('comments_comment.deleted_at'));
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    public function article(): BelongsTo
    {
        return $this->belongsTo(Article::class, 'article_id');
    }

    /** `Comment.delete()` of the fixture: `self.deleted_at = timezone.now(); self.save(update_fields=["deleted_at"])`. */
    public function retire(): void
    {
        $this->deleted_at = now();
        $this->save();
    }
}
