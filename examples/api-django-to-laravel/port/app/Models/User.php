<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/**
 * `accounts.User` on Django's table. No Eloquent timestamps (Django's columns are `date_joined`, `last_login`).
 * NOTE `followers` is declared on the FOLLOWED user: accounts_user_followers.from_user_id is the followed user and
 * to_user_id the follower (`profile.followers.add(request.user)`, data.02).
 */
class User extends Model
{
    protected $table = 'accounts_user';

    public $timestamps = false;

    protected $dateFormat = 'Y-m-d H:i:s.uP';

    protected $guarded = [];

    protected $casts = ['is_active' => 'boolean', 'is_staff' => 'boolean', 'is_superuser' => 'boolean', 'date_joined' => 'datetime'];

    public function followers(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'accounts_user_followers', 'from_user_id', 'to_user_id');
    }

    /** `obj.followers.filter(pk=user.id).exists()`. */
    public function isFollowedBy(?User $user): bool
    {
        return $user !== null && $this->followers()->where('to_user_id', $user->id)->exists();
    }
}
