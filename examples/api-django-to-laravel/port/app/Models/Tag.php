<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Tag extends Model
{
    protected $table = 'articles_tag';

    public $timestamps = false;

    protected $guarded = [];
}
