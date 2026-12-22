<?php

namespace App\Http\Controllers;

use App\Auth\Passwords;
use App\Auth\TokenAuth;
use App\Auth\Tokens;
use App\Django\Pages;
use App\Models\User;
use App\Ninja\Errors;
use App\Ninja\Input;
use App\Support\Effects;
use App\Support\Out;
use App\Support\Text;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * apps/accounts/api.py: registration, login, the current user, profiles and follows. Each view keeps the original's
 * order: authentication, body, lookup, permission, write, side effect, answer (per-unit.02).
 */
class Accounts
{
    /** `clean_integrity_error`: the column of the `Key (col)=(...)` detail of PostgreSQL's unique violation (data.10). */
    public static function uniqueField(\Throwable $e): ?string
    {
        return preg_match('/Key \(([^)]*)\)=/', $e->getMessage(), $m) ? $m[1] : null;
    }

    /** POST /api/users: `non_empty` runs before the type check (mode="before"), `email_format` after it (ninja.05). */
    public function register(Request $request): Response
    {
        $user = Input::root($request, 'user');
        $e = new Errors;
        $email = Input::reqStr($e, $user, 'email', true, 0);
        if ($email !== null) {
            $email = Text::validEmail($email);
            if ($email === null) {
                $e->add('email', Input::INVALID);
            }
        }
        $password = Input::reqStr($e, $user, 'password', true, 128);
        $username = Input::reqStr($e, $user, 'username', true, 60);
        $e->check();
        try {
            // `User.objects.create_user(email, username=..., password=...)`: no email normalisation beyond the schema's
            $u = User::create([
                'password' => Passwords::make($password), 'last_login' => null, 'is_superuser' => false, 'is_staff' => false,
                'is_active' => true, 'date_joined' => now(), 'email' => $email, 'username' => $username, 'bio' => '', 'image' => null,
            ]);
        } catch (UniqueConstraintViolationException $err) {
            return Pages::fieldError(409, self::uniqueField($err) ?? 'unknown', 'has already been taken');
        }
        $u->refresh();

        return Pages::json(201, Out::user($u, Tokens::create($u)));
    }

    /** POST /api/users/login: type, then `non_empty`, then `email_format`, then Django's `authenticate`. */
    public function login(Request $request): Response
    {
        $user = Input::root($request, 'user');
        $e = new Errors;
        $email = Input::reqStr($e, $user, 'email', false, 0);
        if ($email !== null) {
            if ($email === '') {
                $e->add('email', Input::BLANK);
            } elseif (($n = Text::validEmail($email)) !== null) {
                $email = $n;
            } else {
                $e->add('email', Input::INVALID);
            }
        }
        $password = Input::reqStr($e, $user, 'password', false, 128);
        if ($password === '') {
            $e->add('password', Input::BLANK);
        }
        $e->check();
        $u = User::where('email', $email)->first();
        if ($u === null || ! $u->is_active || ! Passwords::check($password, $u->password)) {
            return Pages::fieldError(401, 'credentials', 'invalid');
        }

        return Pages::json(200, Out::user($u, Tokens::create($u)));
    }

    /** GET /api/user: a new token (and session row) on every call. */
    public function current(Request $request): Response
    {
        $me = TokenAuth::required($request);

        return Pages::json(200, Out::user($me, Tokens::create($me)));
    }

    /**
     * One field of UserInPartialUpdateInSchema (`Email | str | None | _Empty`, then `none_to_blank`): [given, value]. An
     * object validates as `_Empty`, the same as absent; a value no member accepts gets one error per member, under the
     * member's tag (pydantic folds `None` into a nullable schema around the union: `str` and `_Empty`) (ninja.03).
     */
    private static function partial(Errors $e, mixed $user, string $field): array
    {
        $v = Input::get($user, $field);
        if ($v === Input::MISSING || $v instanceof \stdClass) {
            return [false, ''];
        }
        if ($v === null) {
            return [true, ''];
        }
        if (is_string($v)) {
            return [true, $v];
        }
        $e->add('str', Input::NOT_STR);
        $e->add('_Empty', 'Input should be a valid dictionary or instance of _Empty');

        return [false, ''];
    }

    /** PUT /api/user: behaves like a PATCH. A taken email or username fails in `save()`: an unhandled error (500). */
    public function update(Request $request): Response
    {
        $me = TokenAuth::required($request);
        $user = Input::root($request, 'user');
        $e = new Errors;
        [$hasEmail, $email] = self::partial($e, $user, 'email');
        if ($hasEmail) {
            if ($email === '') {
                $e->add('email', Input::BLANK);
            } elseif (($n = Text::validEmail($email)) !== null) {
                $email = $n;
            } else {
                $e->add('email', Input::INVALID);
            }
        }
        [$hasBio, $bio] = self::partial($e, $user, 'bio');
        [$hasImage, $image] = self::partial($e, $user, 'image');
        [$hasUsername, $username] = self::partial($e, $user, 'username');
        if ($hasUsername && $username === '') {
            $e->add('username', Input::BLANK);
        }
        [$hasPassword, $password] = self::partial($e, $user, 'password');
        if ($hasPassword) {
            if ($password === '') {
                $e->add('password', Input::BLANK);
            } elseif (Input::pyLen($password) < 8) {
                $e->add('password', 'must be at least 8 characters long');
            }
        }
        $e->check();
        if ($hasEmail) {
            $me->email = $email;
        }
        if ($hasBio) {
            $me->bio = $bio;
        }
        if ($hasImage) {
            $me->image = $image;
        }
        if ($hasUsername) {
            $me->username = $username;
        }
        if ($hasPassword) {
            $me->password = Passwords::make($password);
        }
        $me->save();

        return Pages::json(200, Out::user($me, Tokens::create($me)));
    }

    /** `get_or_404(User, "profile", username=username)`. */
    private static function findProfile(string $username): User
    {
        return User::where('username', $username)->first() ?? Pages::notFound('profile');
    }

    /** GET /api/profiles/{username} (pass_even). */
    public function profile(Request $request, string $username): Response
    {
        $viewer = TokenAuth::optional($request);
        $p = self::findProfile($username);

        return Pages::json(200, ['profile' => Out::profile($p, $p->isFollowedBy($viewer))]);
    }

    /** POST /api/profiles/{username}/follow: 403 for yourself, 409 with a null body when already following, then the mail. */
    public function follow(Request $request, string $username): Response
    {
        $me = TokenAuth::required($request);
        $p = self::findProfile($username);
        if ((int) $p->id === (int) $me->id) {
            Pages::forbidden($request->getPathInfo());
        }
        if ($p->isFollowedBy($me)) {
            return Pages::json(409, null);
        }
        $p->followers()->attach($me->id);
        Effects::authorFollowed($p, $me);

        return Pages::json(200, ['profile' => Out::profile($p, true)]);
    }

    /** DELETE /api/profiles/{username}/follow */
    public function unfollow(Request $request, string $username): Response
    {
        $me = TokenAuth::required($request);
        $p = self::findProfile($username);
        if ((int) $p->id === (int) $me->id) {
            Pages::forbidden($request->getPathInfo());
        }
        if (! $p->isFollowedBy($me)) {
            return Pages::json(409, null);
        }
        $p->followers()->detach($me->id);

        return Pages::json(200, ['profile' => Out::profile($p, false)]);
    }
}
