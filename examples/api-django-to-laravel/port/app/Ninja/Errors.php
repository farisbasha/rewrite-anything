<?php

namespace App\Ninja;

use App\Django\Pages;

/**
 * The `errors` object of the validation handler in config/urls.py: `{<last element of loc>: [messages]}` in the order
 * pydantic reports them (ninja.03). Encoded as a JSON object even when the only key is a list index (`"0"`): a PHP array
 * with key 0 would encode as a list.
 */
final class Errors
{
    /** @var array<string, list<string>> */
    private array $msgs = [];

    public function add(string $field, string $message): void
    {
        $this->msgs[$field][] = $message;
    }

    /** The 422 when anything was added. */
    public function check(): void
    {
        if ($this->msgs !== []) {
            Pages::abort(Pages::json(422, ['errors' => (object) $this->msgs]));
        }
    }
}
