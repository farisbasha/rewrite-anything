<?php

namespace App\Http\Controllers;

use App\Auth\TokenAuth;
use App\Django\DjangoMiddleware;
use App\Django\Pages;
use App\Models\Article;
use App\Models\Tag;
use App\Models\User;
use App\Ninja\Errors;
use App\Ninja\Input;
use App\Support\Effects;
use App\Support\Out;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

/** apps/articles/api.py: articles, favorites, the feed and tags. */
class Articles
{
    /** `get_or_404(Article.objects.with_favorites(user), "article", <col>=v)`. */
    private static function find(?User $viewer, string $col, mixed $v): Article
    {
        return Article::query()->withFavorites($viewer)->where("articles_article.$col", $v)->first()
            ?? Pages::notFound('article');
    }

    private static function one(Article $a, ?User $viewer, int $status): Response
    {
        return Pages::json($status, ['article' => Out::articles([$a], $viewer, false)[0]]);
    }

    /**
     * POST /api/articles/{slug}/favorite: a second favorite returns 409 from a route that lists only 200 and 404, which
     * ninja refuses: an unhandled error (500).
     */
    public function favorite(Request $request, string $slug): Response
    {
        $me = TokenAuth::required($request);
        $a = self::find($me, 'slug', $slug);
        if (Out::bool($a->is_favorite)) {
            throw new \RuntimeException('ninja ConfigError: 409 is not a declared response code');
        }
        $a->favorites()->attach($me->id);

        return self::one(self::find($me, 'id', $a->id), $me, 200);
    }

    /** DELETE /api/articles/{slug}/favorite: `get_or_404(article.favorites, "article", id=request.user.id)` first. */
    public function unfavorite(Request $request, string $slug): Response
    {
        $me = TokenAuth::required($request);
        $a = self::find($me, 'slug', $slug);
        if (! $a->favorites()->where('accounts_user.id', $me->id)->exists()) {
            Pages::notFound('article');
        }
        $a->favorites()->detach($me->id);

        return self::one(self::find($me, 'id', $a->id), $me, 200);
    }

    /** GET /api/articles/feed: articles of the authors the user follows, newest first. */
    public function feed(Request $request): Response
    {
        $me = TokenAuth::required($request);
        [$limit, $offset] = Input::page($request);
        $q = fn () => Article::query()->whereIn('author_id',
            DB::table('accounts_user_followers')->where('to_user_id', $me->id)->select('from_user_id'));
        $list = Input::window($offset, $limit)
            ? $q()->withFavorites($me)->orderByDesc('created')->orderByDesc('id')->offset($offset)->limit($limit)->get()
            : [];
        $total = $q()->count();

        return Pages::json(200, ['articlesCount' => $total, 'articles' => Out::articles($list, $me, true)]);
    }

    /**
     * GET /api/articles has no `auth=`: the token is never read, so `favorited` and `following` are always false. The view
     * reads Django's lazy `request.user`, which loads the session, so SessionMiddleware adds `Vary: Cookie` to whatever
     * the view answers, a 500 too, but not to ninja's 422 for a bad query (headers.04).
     */
    public function index(Request $request): Response
    {
        [$limit, $offset] = Input::page($request);
        try {
            $response = $this->listView($request, $limit, $offset);
        } catch (HttpResponseException $e) {
            $response = $e->getResponse();
        } catch (Throwable $e) {
            report($e);
            $response = Pages::serverErrorPage();
        }
        DjangoMiddleware::patchVary($response, 'Cookie');

        return $response;
    }

    private function listView(Request $request, int $limit, int $offset): Response
    {
        $filter = function () use ($request) {
            $q = Article::query();
            // an empty value is no filter
            if (($tag = Input::query($request, 'tag')) !== null && $tag !== '') {
                $q->whereExists(fn ($s) => $s->from('articles_article_tags as at')->join('articles_tag as t', 't.id', '=', 'at.tag_id')
                    ->whereColumn('at.article_id', 'articles_article.id')->where('t.name', $tag));
            }
            if (($author = Input::query($request, 'author')) !== null && $author !== '') {
                $q->whereExists(fn ($s) => $s->from('accounts_user as u')->whereColumn('u.id', 'articles_article.author_id')
                    ->where('u.username', $author));
            }
            if (($fav = Input::query($request, 'favorited')) !== null && $fav !== '') {
                $q->whereExists(fn ($s) => $s->from('articles_article_favorites as f')->join('accounts_user as u', 'u.id', '=', 'f.user_id')
                    ->whereColumn('f.article_id', 'articles_article.id')->where('u.username', $fav));
            }

            return $q;
        };
        $list = Input::window($offset, $limit)
            ? $filter()->withFavorites(null)->orderByDesc('created')->orderByDesc('id')->offset($offset)->limit($limit)->get()
            : [];
        $total = $filter()->count();

        return Pages::json(200, ['articles' => Out::articles($list, null, true), 'articlesCount' => $total]);
    }

    /**
     * `Tag.objects.get_or_create(name=name)` per name: autocommit, before and outside the article's transaction, so a
     * failed article write leaves its tags behind (data.04).
     *
     * @param  list<string>  $names
     * @return list<int>
     */
    private static function tagIds(array $names): array
    {
        $ids = [];
        foreach ($names as $name) {
            $ids[] = (int) Tag::firstOrCreate(['name' => $name])->id;
        }

        return $ids;
    }

    /** POST /api/articles: tags first; a slug clash is 409 on `title`; the webhook after the commit. */
    public function store(Request $request): Response
    {
        $me = TokenAuth::required($request);
        $art = Input::root($request, 'article');
        $e = new Errors;
        foreach (['title', 'description', 'body'] as $f) {
            $v = Input::reqStr($e, $art, $f, false, 0);
            if ($v === '') {
                $e->add($f, Input::BLANK);
            }
            $vals[$f] = $v;
        }
        [$hasTags, $tags] = Input::optStrList($e, $art, 'tagList');
        $e->check();
        $ids = $hasTags ? self::tagIds($tags) : [];
        $slug = Article::slugFor($vals['title'], 0);
        try {
            $id = DB::transaction(function () use ($me, $vals, $slug, $ids) {
                $now = now();
                $a = Article::create(['author_id' => $me->id, 'title' => $vals['title'], 'summary' => $vals['description'],
                    'content' => $vals['body'], 'created' => $now, 'updated' => $now, 'slug' => $slug]);
                if ($ids) {
                    $a->tags()->sync($ids);
                }

                return $a->id;
            });
        } catch (UniqueConstraintViolationException $err) {
            $field = Accounts::uniqueField($err);

            return Pages::fieldError(409, ($field === null || $field === 'slug') ? 'title' : $field, 'has already been taken');
        }
        $a = self::find($me, 'id', $id);
        Effects::articlePublished($a->slug, $a->title, $me->username);

        return self::one($a, $me, 201);
    }

    /** GET /api/articles/{slug} (pass_even) */
    public function show(Request $request, string $slug): Response
    {
        $viewer = TokenAuth::optional($request);

        return self::one(self::find($viewer, 'slug', $slug), $viewer, 200);
    }

    /**
     * DELETE /api/articles/{slug}: only the author; Django's collector deletes the comments (soft-deleted ones too), the
     * tag links and the favorites itself, then the article, in one transaction (data.07).
     */
    public function destroy(Request $request, string $slug): Response
    {
        $me = TokenAuth::required($request);
        $a = Article::where('slug', $slug)->first() ?? Pages::notFound('article');
        if ((int) $a->author_id !== (int) $me->id) {
            Pages::forbidden($request->getPathInfo());
        }
        DB::transaction(function () use ($a) {
            DB::table('comments_comment')->where('article_id', $a->id)->delete();
            $a->tags()->detach();
            $a->favorites()->detach();
            $a->delete();
        });

        return Pages::noContent();
    }

    /**
     * PUT /api/articles/{slug}: behaves like a PATCH. `save()` recomputes the slug every time but writes it only with a
     * new title; the answer prints the recomputed one; a null title, description or body fails in the database (NOT
     * NULL): an unhandled error (500). The answer is the in-memory article: annotations from before the update.
     */
    public function update(Request $request, string $slug): Response
    {
        $me = TokenAuth::required($request);
        $art = Input::root($request, 'article');
        $e = new Errors;
        [$hasTitle, $title] = Input::optNullableStr($e, $art, 'title');
        [$hasSummary, $summary] = Input::optNullableStr($e, $art, 'description');
        [$hasContent, $content] = Input::optNullableStr($e, $art, 'body');
        [$hasTags, $tags] = Input::optStrList($e, $art, 'tagList');
        $e->check();
        $a = self::find($me, 'slug', $slug);
        if ((int) $a->author_id !== (int) $me->id) {
            Pages::forbidden($request->getPathInfo());
        }
        $ids = $hasTags ? self::tagIds($tags) : null;
        $newSlug = Article::slugFor($hasTitle ? ($title ?? 'None') : $a->title, (int) $a->id);
        $sets = [];
        if ($hasTitle) {
            $sets['title'] = $title;
            $sets['slug'] = $newSlug;
        }
        if ($hasSummary) {
            $sets['summary'] = $summary;
        }
        if ($hasContent) {
            $sets['content'] = $content;
        }
        $now = now();
        $sets['updated'] = $now->format('Y-m-d H:i:s.uP');
        DB::transaction(function () use ($a, $sets, $ids) {
            DB::table('articles_article')->where('id', $a->id)->update($sets);
            if ($ids !== null) {
                $a->tags()->sync($ids);
            }
        });
        $a->slug = $newSlug;
        $a->updated = $now;
        if ($hasTitle) {
            $a->title = $title;
        }
        if ($hasSummary) {
            $a->summary = $summary;
        }
        if ($hasContent) {
            $a->content = $content;
        }

        return self::one($a, $me, 200);
    }

    /** GET /api/tags: `Tag.objects.all()`, in creation order. */
    public function tags(): Response
    {
        return Pages::json(200, ['tags' => Tag::query()->orderBy('id')->pluck('name')->all()]);
    }
}
