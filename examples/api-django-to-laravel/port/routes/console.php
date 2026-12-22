<?php

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;

// Django's tables, created by the port at start instead of `migrate`, which would add Laravel's `migrations` table and
// own the schema (data.01).
Artisan::command('django:schema', function () {
    DB::unprepared(file_get_contents(base_path('database/schema.sql')));
    $this->info('tables ready');
})->purpose("Create the original's tables when they are missing");
