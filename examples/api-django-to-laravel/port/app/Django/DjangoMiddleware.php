<?php

namespace App\Django;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * The original's MIDDLEWARE (config/settings.py) around everything, the 404, 405 and 500 pages included (headers.*):
 * - URL resolution: Django never matches a path with a trailing slash to these patterns (Laravel's matcher trims it);
 * - CorsMiddleware (CORS_ORIGIN_ALLOW_ALL): `Vary: origin` on every answer, `Access-Control-Allow-Origin: *` with an Origin;
 * - XFrameOptionsMiddleware and SecurityMiddleware: their four headers, each only when the answer has none;
 * - no `Cache-Control` (Symfony's header bag adds `no-cache, private`), and Django's content type on a 204 (Symfony's
 *   prepare() removes it).
 */
class DjangoMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        $path = rawurldecode($request->getPathInfo());
        $response = ($path !== '/' && str_ends_with($path, '/')) ? Pages::notFoundPage() : $next($request);

        $h = $response->headers;
        self::patchVary($response, 'origin');
        if ($request->headers->has('Origin')) {
            self::setDefault($response, 'Access-Control-Allow-Origin', '*');
        }
        self::setDefault($response, 'X-Frame-Options', 'DENY');
        self::setDefault($response, 'X-Content-Type-Options', 'nosniff');
        self::setDefault($response, 'Referrer-Policy', 'same-origin');
        self::setDefault($response, 'Cross-Origin-Opener-Policy', 'same-origin');
        $h->remove('Cache-Control');
        if ($response->getStatusCode() === 204) {
            $h->set('Content-Type', Pages::HTML);
        }

        return $response;
    }

    /** `response.headers.setdefault(name, value)`. */
    public static function setDefault(Response $response, string $name, string $value): void
    {
        if (! $response->headers->has($name)) {
            $response->headers->set($name, $value);
        }
    }

    /** `django.utils.cache.patch_vary_headers`: add a name unless it (or `*`) is there, case-insensitive. */
    public static function patchVary(Response $response, string $name): void
    {
        $names = [];
        foreach ($response->headers->all('vary') as $v) {
            foreach (explode(',', $v) as $x) {
                if (($x = trim($x)) !== '') {
                    $names[] = $x;
                }
            }
        }
        foreach ($names as $x) {
            if ($x === '*' || strcasecmp($x, $name) === 0) {
                return;
            }
        }
        $names[] = $name;
        $response->headers->set('Vary', implode(', ', $names));
    }
}
