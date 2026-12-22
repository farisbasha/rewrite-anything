<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;

/**
 * The side effects of the proof's fixture patch (helpers/effects.py): mail over SMTP and a webhook POST, inside the
 * request after the write. A failure propagates: Django's 500 page with the row already stored (effects.*).
 */
final class Effects
{
    /** `send_mail(subject, text, None, [to])`: plain text from DEFAULT_FROM_EMAIL (config/mail.php). */
    private static function send(string $to, string $subject, string $text): void
    {
        Mail::raw($text, function ($m) use ($to, $subject) {
            $m->to($to)->subject($subject);
        });
    }

    public static function authorFollowed(User $author, User $follower): void
    {
        self::send($author->email, "{$follower->username} is now following you",
            "Hi {$author->username},\n\n{$follower->username} is now following you.\n");
    }

    /** `comment_posted`: the article's author is not told about their own comment. */
    public static function commentPosted(User $owner, User $commenter, string $title, string $content): void
    {
        if ((int) $owner->id === (int) $commenter->id) {
            return;
        }
        self::send($owner->email, "New comment on \"{$title}\"",
            "Hi {$owner->username},\n\n{$commenter->username} commented on \"{$title}\":\n\n{$content}");
    }

    /**
     * `article_published`: a JSON POST to WEBHOOK_URL, none when it is empty; `urlopen` raises on an answer that is not
     * 2xx, so `throw()` (Laravel's client does not throw by itself).
     */
    public static function articlePublished(string $slug, string $title, string $author): void
    {
        $url = (string) getenv('WEBHOOK_URL');
        if ($url === '') {
            return;
        }
        Http::timeout(3)->acceptJson()->asJson()
            ->post($url, ['event' => 'article.published', 'slug' => $slug, 'title' => $title, 'author' => $author])
            ->throw();
    }
}
