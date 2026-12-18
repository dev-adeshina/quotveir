<?php

namespace App\Domain\Accounts;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class RegisterAccount
{
    public static function normalizeEmail(string $email): string
    {
        return Str::lower(trim($email));
    }

    public function register(string $name, string $email, #[\SensitiveParameter] string $password): User
    {
        return DB::transaction(function () use ($name, $email, $password): User {
            return User::query()->create([
                'name' => trim($name),
                'email' => self::normalizeEmail($email),
                'password' => $password,
            ]);
        });
    }
}
