<?php

use App\Models\User;
use Illuminate\Support\Facades\Gate;

it('allows an account owner to view their own user record', function () {
    $user = User::factory()->create();

    expect(Gate::forUser($user)->allows('view', $user))->toBeTrue();
});

it('denies an account owner access to another user record', function () {
    $user = User::factory()->create();
    $anotherUser = User::factory()->create();

    expect(Gate::forUser($user)->allows('view', $anotherUser))->toBeFalse();
});
