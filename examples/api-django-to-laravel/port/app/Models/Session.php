<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** jwt-ninja 1.1.0's `Session` (`jwt_ninja_session`): one row per issued token, its id `token_urlsafe(32)`. */
class Session extends Model
{
    protected $table = 'jwt_ninja_session';

    public $timestamps = false;

    public $incrementing = false;

    protected $keyType = 'string';

    protected $dateFormat = 'Y-m-d H:i:s.uP';

    protected $guarded = [];

    protected $casts = ['created_at' => 'datetime', 'updated_at' => 'datetime', 'expired_at' => 'datetime'];
}
