<?php

namespace App\Django;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\Route;

/**
 * Django's URL patterns (config/urls.py and the three app routers) on Laravel's router (routing.01): one Route::any()
 * per pattern, in Django's order, so the PATH picks the pattern as Django resolves it; the method is dispatched here and
 * a method the pattern has no view for is ninja's 405, never another pattern's route.
 */
final class Urls
{
    /** @var array<string, array<string, array{0: class-string, 1: string}>> */
    private static array $patterns = [];

    /** @param array<string, array{0: class-string, 1: string}> $views method => [controller, action] */
    public static function pattern(string $path, array $views): void
    {
        self::$patterns[$path] = $views;
        Route::any($path, function (Request $request) use ($views) {
            $view = $views[$request->getMethod()] ?? null;
            if ($view === null) {
                return Pages::notAllowed(array_keys($views));
            }

            return App::call([App::make($view[0]), $view[1]], $request->route()->parameters());
        });
    }

    /** The methods of the pattern a decoded path resolves to, or null. */
    public static function methodsFor(string $path): ?array
    {
        foreach (self::$patterns as $pattern => $views) {
            $re = '#^'.preg_replace('#\\\\\{[a-z_]+\\\\\}#', '[^/]+', preg_quote($pattern, '#')).'$#';
            if (preg_match($re, $path)) {
                return array_keys($views);
            }
        }

        return null;
    }
}
