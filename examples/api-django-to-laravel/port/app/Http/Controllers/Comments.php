<?php

namespace App\Http\Controllers;

use App\Auth\TokenAuth;
use App\Django\Pages;
use App\Models\Article;
use App\Models\Comment;
use App\Ninja\Errors;
use App\Ninja\Input;
use App\Support\Effects;
use App\Support\Out;
use App\Support\Time;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** apps/comments/api.py: comments of an article. A deleted comment keeps its row (the fixture's retention patch). */
class Comments
{
    private static function findArticle(string $slug): Article
    {
        return Article::where('slug', $slug)->first() ?? Pages::notFound('article');
    }

    private static function out(Comment $c, bool $following): array
    {
        return ['id' => (int) $c->id, 'body' => $c->content, 'createdAt' => Time::django($c->created),
            'updatedAt' => Time::django($c->updated), 'author' => Out::profile($c->author, $following)];
    }

    /** GET /api/articles/{slug}/comments (pass_even): live comments, newest first, `following` per author. */
    public function index(Request $request, string $slug): Response
    {
        $viewer = TokenAuth::optional($request);
        $article = self::findArticle($slug);
        $list = Comment::with('author')->where('article_id', $article->id)->orderByDesc('created')->orderByDesc('id')->get();
        $followed = Out::followedAmong($viewer, $list->pluck('author_id')->map(fn ($v) => (int) $v)->all());

        return Pages::json(200, ['comments' => $list->map(fn ($c) => self::out($c, isset($followed[(int) $c->author_id])))->all()]);
    }

    /** POST /api/articles/{slug}/comments: the body before the article; the article's author gets a mail unless they wrote it. */
    public function store(Request $request, string $slug): Response
    {
        $me = TokenAuth::required($request);
        $comment = Input::root($request, 'comment');
        $e = new Errors;
        $text = Input::reqStr($e, $comment, 'body', false, 0);
        if ($text === '') {
            $e->add('body', Input::BLANK);
        }
        $e->check();
        $article = self::findArticle($slug);
        $now = now();
        $c = Comment::create(['article_id' => $article->id, 'author_id' => $me->id, 'content' => $text, 'created' => $now, 'updated' => $now]);
        Effects::commentPosted($article->author, $me, $article->title, $text);
        $c->setRelation('author', $me);

        // the author does not follow themselves
        return Pages::json(201, ['comment' => self::out($c, false)]);
    }

    /**
     * DELETE /api/articles/{slug}/comments/{comment_id}: the id as an int (422), then the article (404), then the comment by
     * id alone through the manager that hides deleted ones (404), then its author or the article's author (403).
     */
    public function destroy(Request $request, string $slug, string $comment_id): Response
    {
        $me = TokenAuth::required($request);
        $cid = Input::pyInt($comment_id);
        if ($cid === null) {
            return Pages::fieldError(422, 'comment_id', Input::NOT_INT);
        }
        self::findArticle($slug);
        $c = Comment::with('article')->find($cid) ?? Pages::notFound('comment');
        if ((int) $c->author_id !== (int) $me->id && (int) $c->article->author_id !== (int) $me->id) {
            Pages::forbidden($request->getPathInfo());
        }
        $c->retire();

        return Pages::noContent();
    }
}
