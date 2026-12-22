<?php

namespace App\Django;

use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\MethodNotAllowedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Throwable;

/**
 * Laravel's exception rendering replaced by Django's answers (routing.*): no Laravel error view, no `{"message": ...}`
 * JSON for a request that accepts JSON.
 */
final class Errors
{
    public static function register(Exceptions $exceptions): void
    {
        $exceptions->render(function (Throwable $e, Request $request) {
            if ($e instanceof HttpResponseException) {
                return $e->getResponse();
            }
            if ($e instanceof NotFoundHttpException) {
                return Pages::notFoundPage();
            }
            if ($e instanceof MethodNotAllowedHttpException) {
                // a method Route::any() does not register (TRACE, PROPFIND ...) on one of Django's patterns
                $methods = Urls::methodsFor(rawurldecode($request->getPathInfo()));

                return $methods ? Pages::notAllowed($methods) : Pages::notFoundPage();
            }

            // anything else is unhandled in the original too: Django logs it and answers its HTML 500 page
            return Pages::serverErrorPage();
        });
    }
}
