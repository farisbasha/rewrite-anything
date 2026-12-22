<?php

use App\Django\DjangoMiddleware;
use App\Django\Errors;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    // the routes are Django's URL patterns, outside any middleware group (no session, cookies or CSRF: routing.01)
    ->withRouting(
        using: function () {
            require __DIR__.'/../routes/django.php';
        },
        commands: __DIR__.'/../routes/console.php',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Laravel's global stack (TrimStrings, ConvertEmptyStringsToNull, HandleCors, ValidatePostSize ...) is replaced as a
        // whole by the response half of Django's MIDDLEWARE (headers.*)
        $middleware->use([DjangoMiddleware::class]);
    })
    ->withEvents(discover: false)
    ->withExceptions(function (Exceptions $exceptions): void {
        Errors::register($exceptions);
    })->create();
