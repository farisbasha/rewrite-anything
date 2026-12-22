<?php

namespace App\Django;

use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Response;

/**
 * The answers Django and django-ninja give outside a view's own JSON: the HTML 404, 405 and 500 pages of
 * django/views/defaults.py (DEBUG off, no templates), ninja's JSON rendering, the exception handlers of config/urls.py
 * (routing.*). Every answer is a plain Response with Django's Content-Type, never Laravel's JsonResponse or error views.
 */
final class Pages
{
    public const NOT_FOUND = "\n<!doctype html>\n<html lang=\"en\">\n<head>\n  <title>Not Found</title>\n</head>\n<body>\n  <h1>Not Found</h1><p>The requested resource was not found on this server.</p>\n</body>\n</html>\n";

    public const SERVER_ERROR = "\n<!doctype html>\n<html lang=\"en\">\n<head>\n  <title>Server Error (500)</title>\n</head>\n<body>\n  <h1>Server Error (500)</h1><p></p>\n</body>\n</html>\n";

    public const HTML = 'text/html; charset=utf-8';

    public const JSON = 'application/json; charset=utf-8';

    public static function html(int $status, string $body): Response
    {
        return new Response($body, $status, ['Content-Type' => self::HTML]);
    }

    /** ninja's JSONRenderer: `json.dumps` of the data, `application/json; charset=utf-8`; `null` is the body `null`. */
    public static function json(int $status, mixed $data): Response
    {
        return new Response(json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR), $status,
            ['Content-Type' => self::JSON]);
    }

    public static function notFoundPage(): Response
    {
        return self::html(404, self::NOT_FOUND);
    }

    public static function serverErrorPage(): Response
    {
        return self::html(500, self::SERVER_ERROR);
    }

    /** ninja's PathView._not_allowed: HttpResponseNotAllowed(methods, content=b"Method not allowed"). */
    public static function notAllowed(array $methods): Response
    {
        $r = self::html(405, 'Method not allowed');
        $r->headers->set('Allow', implode(', ', $methods));

        return $r;
    }

    /** `HttpResponse(status=204)`: no body, Django's default content type (put back by DjangoMiddleware, headers.04). */
    public static function noContent(): Response
    {
        return self::html(204, '');
    }

    /** `{"errors": {field: [message]}}` (the handlers of config/urls.py). */
    public static function fieldError(int $status, string $field, string $message): Response
    {
        return self::json($status, ['errors' => (object) [$field => [$message]]]);
    }

    /** Stop the view here with this answer (the Django exception raised deep in a helper). */
    public static function abort(Response $response): never
    {
        throw new HttpResponseException($response);
    }

    /** `ResourceNotFound(resource)` through the Http404 handler. */
    public static function notFound(string $resource): never
    {
        self::abort(self::fieldError(404, $resource, 'not found'));
    }

    /** ninja's AuthenticationError through the HttpError handler: 401. */
    public static function unauthorized(): never
    {
        self::abort(self::fieldError(401, 'token', 'is missing'));
    }

    /** `AuthorizationError`: config/urls.py names the resource after the URL, not after the code that refused. */
    public static function forbidden(string $path): never
    {
        self::abort(self::fieldError(403, self::resourceFromPath($path), 'forbidden'));
    }

    /** `_resource_from_path` of config/urls.py. */
    public static function resourceFromPath(string $path): string
    {
        return match (true) {
            str_contains($path, '/comments/') => 'comment',
            str_contains($path, '/profiles/') => 'profile',
            str_contains($path, '/articles/') => 'article',
            default => 'resource',
        };
    }
}
