<?php

namespace App\Support;

use App\Models\Article;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/** The original's output schemas (ProfileSchema, UserMineSchema, ArticleOutSchema, ArticleListOutSchema). */
final class Out
{
    /** The schemas' `v or None`: an empty bio or image prints null. */
    public static function orNull(?string $v): ?string
    {
        return ($v === null || $v === '') ? null : $v;
    }

    public static function profile(User $u, bool $following): array
    {
        return ['username' => $u->username, 'following' => $following, 'bio' => self::orNull($u->bio), 'image' => self::orNull($u->image)];
    }

    public static function user(User $u, string $token): array
    {
        return ['user' => ['username' => $u->username, 'email' => $u->email, 'bio' => self::orNull($u->bio),
            'image' => self::orNull($u->image), 'token' => $token]];
    }

    /** The authors among $ids that $viewer follows (an `Exists` annotation per row, one query for a page). */
    public static function followedAmong(?User $viewer, array $ids): array
    {
        if ($viewer === null || $ids === []) {
            return [];
        }

        return array_fill_keys(DB::table('accounts_user_followers')->where('to_user_id', $viewer->id)
            ->whereIn('from_user_id', array_values(array_unique($ids)))->pluck('from_user_id')->map(fn ($v) => (int) $v)->all(), true);
    }

    /**
     * ArticleOutSchema for a page of articles (`listing`: ArticleListOutSchema, without `body`). `tagList` is
     * `sorted(t.name for t in obj.tags.all())`: an empty list prints `[]`. `following` comes from the viewer the
     * original's `request.user` is (null: anonymous, never following).
     *
     * @param  iterable<Article>  $list
     */
    public static function articles(iterable $list, ?User $viewer, bool $listing): array
    {
        $list = collect($list);
        if ($list->isEmpty()) {
            return [];
        }
        $ids = $list->pluck('id')->map(fn ($v) => (int) $v)->all();
        $authorIds = $list->pluck('author_id')->map(fn ($v) => (int) $v)->all();
        $authors = User::whereIn('id', array_values(array_unique($authorIds)))->get()->keyBy('id');
        $tags = [];
        foreach (DB::table('articles_article_tags as at')->join('articles_tag as t', 't.id', '=', 'at.tag_id')
            ->whereIn('at.article_id', $ids)->get(['at.article_id', 't.name']) as $row) {
            $tags[(int) $row->article_id][] = $row->name;
        }
        $followed = self::followedAmong($viewer, $authorIds);
        $out = [];
        foreach ($list as $a) {
            $tagList = $tags[(int) $a->id] ?? [];
            sort($tagList, SORT_STRING);
            $item = [
                'slug' => $a->slug,
                'title' => $a->title,
                'description' => $a->summary,
                'body' => $a->content,
                'createdAt' => Time::django($a->created),
                'updatedAt' => Time::django($a->updated),
                'favorited' => self::bool($a->is_favorite),
                'favoritesCount' => (int) $a->num_favorites,
                'author' => self::profile($authors[(int) $a->author_id], isset($followed[(int) $a->author_id])),
                'tagList' => $tagList,
            ];
            if ($listing) {
                unset($item['body']);
            }
            $out[] = $item;
        }

        return $out;
    }

    /** PostgreSQL booleans as PDO returns them. */
    public static function bool(mixed $v): bool
    {
        return $v === true || $v === 1 || $v === 't' || $v === '1' || $v === 'true';
    }
}
