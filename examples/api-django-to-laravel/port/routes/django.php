<?php

use App\Django\Urls;
use App\Http\Controllers\Accounts;
use App\Http\Controllers\Articles;
use App\Http\Controllers\Comments;

// The original's URL patterns in Django's order: config/urls.py adds the accounts, articles and comments routers in this
// order, and each router keeps the order of its views (routing.01). `/api/articles/feed` comes before `/api/articles/{slug}`.
Urls::pattern('/api/users', ['POST' => [Accounts::class, 'register']]);
Urls::pattern('/api/users/login', ['POST' => [Accounts::class, 'login']]);
Urls::pattern('/api/user', ['GET' => [Accounts::class, 'current'], 'PUT' => [Accounts::class, 'update']]);
Urls::pattern('/api/profiles/{username}', ['GET' => [Accounts::class, 'profile']]);
Urls::pattern('/api/profiles/{username}/follow', ['POST' => [Accounts::class, 'follow'], 'DELETE' => [Accounts::class, 'unfollow']]);
Urls::pattern('/api/articles/{slug}/favorite', ['POST' => [Articles::class, 'favorite'], 'DELETE' => [Articles::class, 'unfavorite']]);
Urls::pattern('/api/articles/feed', ['GET' => [Articles::class, 'feed']]);
Urls::pattern('/api/articles', ['GET' => [Articles::class, 'index'], 'POST' => [Articles::class, 'store']]);
Urls::pattern('/api/articles/{slug}', ['GET' => [Articles::class, 'show'], 'DELETE' => [Articles::class, 'destroy'], 'PUT' => [Articles::class, 'update']]);
Urls::pattern('/api/tags', ['GET' => [Articles::class, 'tags']]);
Urls::pattern('/api/articles/{slug}/comments', ['GET' => [Comments::class, 'index'], 'POST' => [Comments::class, 'store']]);
Urls::pattern('/api/articles/{slug}/comments/{comment_id}', ['DELETE' => [Comments::class, 'destroy']]);
