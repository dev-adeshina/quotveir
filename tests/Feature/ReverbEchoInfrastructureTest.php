<?php

use App\Events\TestBroadcast;
use App\Http\Middleware\ValidateBroadcastAuthRequest;
use App\Models\User;
use Illuminate\Broadcasting\Broadcasters\PusherBroadcaster;
use Illuminate\Broadcasting\BroadcastException;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Route;
use Mockery\MockInterface;
use Pusher\ApiErrorException;
use Pusher\Pusher;

function configureReverbBroadcastInfrastructure(): void
{
    config()->set('broadcasting.default', 'reverb');
    config()->set('broadcasting.connections.reverb', [
        'driver' => 'reverb',
        'key' => 'test-reverb-key',
        'secret' => 'test-reverb-secret',
        'app_id' => '123456',
        'options' => [
            'host' => 'localhost',
            'port' => 8080,
            'scheme' => 'http',
            'useTLS' => false,
            'path' => '',
        ],
        'client_options' => [],
    ]);

    Broadcast::forgetDrivers();
    require base_path('routes/channels.php');
}

function bindFakePusherToReverb(): MockInterface
{
    $broadcaster = Broadcast::connection('reverb');

    expect($broadcaster)->toBeInstanceOf(PusherBroadcaster::class);

    $pusher = Mockery::mock(Pusher::class);
    $broadcaster->setPusher($pusher);

    return $pusher;
}

test('configures reverb and exposes only blank reverb environment examples', function () {
    expect(config('broadcasting.connections.reverb.driver'))->toBe('reverb')
        ->and(config('reverb.default'))->toBe('reverb')
        ->and(config('reverb.apps.provider'))->toBe('config');

    $broadcastingConfig = File::get(config_path('broadcasting.php'));

    expect($broadcastingConfig)
        ->toContain("env('BROADCAST_CONNECTION', 'reverb')")
        ->toContain("'driver' => 'reverb'");

    $environmentExample = File::get(base_path('.env.example'));

    expect($environmentExample)
        ->toContain("BROADCAST_CONNECTION=reverb\n")
        ->toContain("REVERB_APP_ID=\n")
        ->toContain("REVERB_APP_KEY=\n")
        ->toContain("REVERB_APP_SECRET=\n")
        ->toContain("REVERB_HOST=localhost\n")
        ->toContain("REVERB_PORT=8080\n")
        ->toContain("REVERB_SCHEME=http\n")
        ->toContain('VITE_REVERB_APP_KEY="${REVERB_APP_KEY}"')
        ->toContain('VITE_REVERB_HOST="${REVERB_HOST}"')
        ->toContain('VITE_REVERB_PORT="${REVERB_PORT}"')
        ->toContain('VITE_REVERB_SCHEME="${REVERB_SCHEME}"')
        ->not->toMatch('/^REVERB_APP_(?:ID|KEY|SECRET)=.+/m');

    expect(is_file(config_path('broadcasting.php')))->toBeTrue()
        ->and(is_file(config_path('reverb.php')))->toBeTrue();
});

test('builds a private authenticated user test broadcast event', function () {
    $event = new TestBroadcast(42, '  Hello from Reverb  ');

    expect($event)->toBeInstanceOf(ShouldBroadcast::class)
        ->and($event->broadcastOn())->toHaveCount(1)
        ->and((string) $event->broadcastOn()[0])->toBe('private-test.42')
        ->and($event->broadcastAs())->toBe('test.broadcast')
        ->and($event->broadcastWith())->toBe(['message' => 'Hello from Reverb']);
});

test('rejects invalid test broadcast user ids', function (int $userId) {
    expect(fn () => new TestBroadcast($userId, 'Hello'))->toThrow(
        InvalidArgumentException::class,
        'The broadcast recipient user ID must be a positive integer.',
    );
})->with([
    'zero' => 0,
    'negative' => -1,
]);

test('rejects empty and oversized test broadcast messages', function (string $message) {
    expect(fn () => new TestBroadcast(7, $message))->toThrow(
        InvalidArgumentException::class,
        'The test broadcast message must be between 1 and 280 characters.',
    );
})->with([
    'empty' => '',
    'whitespace' => " \t\n ",
    'too long' => str_repeat('a', TestBroadcast::MAXIMUM_MESSAGE_LENGTH + 1),
    'multibyte too long' => str_repeat('é', TestBroadcast::MAXIMUM_MESSAGE_LENGTH + 1),
]);

test('accepts trimmed maximum length test broadcast messages', function () {
    $maximumMessage = str_repeat('a', TestBroadcast::MAXIMUM_MESSAGE_LENGTH);
    $event = new TestBroadcast(7, "  {$maximumMessage}  ");

    expect($event->message)->toBe($maximumMessage)
        ->and(mb_strlen($event->message))->toBe(TestBroadcast::MAXIMUM_MESSAGE_LENGTH);

    $multibyteEvent = new TestBroadcast(7, str_repeat('é', TestBroadcast::MAXIMUM_MESSAGE_LENGTH));

    expect(mb_strlen($multibyteEvent->message))->toBe(TestBroadcast::MAXIMUM_MESSAGE_LENGTH);
});

test('broadcasts the test event to the configured reverb connection', function () {
    configureReverbBroadcastInfrastructure();
    $user = User::factory()->create();

    $pusher = bindFakePusherToReverb();
    $pusher->shouldReceive('trigger')
        ->once()
        ->with(
            ['private-test.'.$user->id],
            'test.broadcast',
            ['message' => 'Hello from Reverb'],
            [],
        )
        ->andReturn((object) []);

    TestBroadcast::dispatch($user->id, 'Hello from Reverb');
});

test('delivers repeated test broadcasts without suppressing repeated dispatches', function () {
    configureReverbBroadcastInfrastructure();
    $user = User::factory()->create();

    $pusher = bindFakePusherToReverb();
    $pusher->shouldReceive('trigger')
        ->twice()
        ->with(
            ['private-test.'.$user->id],
            'test.broadcast',
            ['message' => 'Repeatable'],
            [],
        )
        ->andReturn((object) []);

    TestBroadcast::dispatch($user->id, 'Repeatable');
    TestBroadcast::dispatch($user->id, 'Repeatable');
});

test('wraps reverb provider failures in a broadcast exception', function () {
    configureReverbBroadcastInfrastructure();

    $pusher = bindFakePusherToReverb();
    $pusher->shouldReceive('trigger')
        ->once()
        ->andThrow(new ApiErrorException('Reverb request failed', 503));

    expect(fn () => TestBroadcast::dispatch(9, 'Failure path'))->toThrow(
        BroadcastException::class,
        'Pusher error: Reverb request failed.',
    );
});

test('authorizes the authenticated user to subscribe to their private channel', function () {
    configureReverbBroadcastInfrastructure();
    $user = User::factory()->create();
    $socketId = '12345.67890';
    $channelName = 'private-test.'.$user->id;
    $expectedAuth = 'test-reverb-key:'.hash_hmac(
        'sha256',
        "{$socketId}:{$channelName}",
        'test-reverb-secret',
    );

    $response = $this->actingAs($user)->post('/broadcasting/auth', [
        'socket_id' => $socketId,
        'channel_name' => $channelName,
    ]);

    $response->assertOk()->assertJson(['auth' => $expectedAuth]);

    $repeatedResponse = $this->actingAs($user)->post('/broadcasting/auth', [
        'socket_id' => $socketId,
        'channel_name' => $channelName,
    ]);

    $repeatedResponse->assertOk()->assertJson(['auth' => $expectedAuth]);
});

test('rejects unauthenticated private channel authorization requests', function () {
    configureReverbBroadcastInfrastructure();

    $this->post('/broadcasting/auth', [
        'socket_id' => '12345.67890',
        'channel_name' => 'private-test.1',
    ])->assertForbidden();
});

test('rejects cross-account private channel authorization requests', function () {
    configureReverbBroadcastInfrastructure();
    $user = User::factory()->create();
    $otherUser = User::factory()->create();

    $this->actingAs($user)->post('/broadcasting/auth', [
        'socket_id' => '12345.67890',
        'channel_name' => 'private-test.'.$otherUser->id,
    ])->assertForbidden();
});

test('rejects unknown channels and channels outside the private test scope', function (string $channelName) {
    configureReverbBroadcastInfrastructure();
    $user = User::factory()->create();

    $this->actingAs($user)->post('/broadcasting/auth', [
        'socket_id' => '12345.67890',
        'channel_name' => $channelName,
    ])->assertForbidden();
})->with([
    'unknown private channel' => ['private-orders.1'],
    'unguarded test channel' => ['test.1'],
    'presence channel' => ['presence-test.1'],
    'empty channel suffix' => ['private-'],
    'invalid channel characters' => ['private-test.one two'],
    'channel with malformed segment' => ['private-test.1.extra'],
]);

test('rejects invalid channel and socket identifiers on the broadcast auth endpoint', function (array $payload) {
    configureReverbBroadcastInfrastructure();
    $user = User::factory()->create();

    $this->actingAs($user)->post('/broadcasting/auth', $payload)->assertForbidden();
})->with([
    'missing channel name' => [['socket_id' => '12345.67890']],
    'non-string channel name' => [['socket_id' => '12345.67890', 'channel_name' => ['private-test.1']]],
    'missing socket id' => [['channel_name' => 'private-test.1']],
    'empty socket id' => [['socket_id' => '', 'channel_name' => 'private-test.1']],
    'non-string socket id' => [['socket_id' => ['12345.67890'], 'channel_name' => 'private-test.1']],
    'socket id without separator' => [['socket_id' => '12345', 'channel_name' => 'private-test.1']],
    'socket id with letters' => [['socket_id' => 'abc.def', 'channel_name' => 'private-test.1']],
    'socket id with trailing separator' => [['socket_id' => '12345.', 'channel_name' => 'private-test.1']],
    'oversized socket id' => [['socket_id' => str_repeat('1', 21).'.1', 'channel_name' => 'private-test.1']],
]);

test('rejects malformed test channel user ids', function (string $suffix) {
    configureReverbBroadcastInfrastructure();
    $user = User::factory()->create();

    $this->actingAs($user)->post('/broadcasting/auth', [
        'socket_id' => '12345.67890',
        'channel_name' => 'private-test.'.$suffix,
    ])->assertForbidden();
})->with([
    'zero' => '0',
    'negative' => '-1',
    'leading zero' => '01',
    'letters' => 'abc',
    'decimal' => '1.5',
    'mixed' => '1abc',
]);

test('registers the broadcast auth route with request validation and without CSRF middleware', function () {
    $route = collect(Route::getRoutes()->getRoutes())
        ->first(fn ($route) => $route->uri() === 'broadcasting/auth');

    expect($route)->not->toBeNull()
        ->and($route->methods())->toContain('POST')
        ->and($route->gatherMiddleware())->toContain(
            ValidateBroadcastAuthRequest::class,
        )
        ->and($route->gatherMiddleware())->not->toContain(
            PreventRequestForgery::class,
        );
});

test('keeps broadcasting infrastructure scoped to the generic test channel', function () {
    $eventFiles = collect(File::files(app_path('Events')))
        ->map(fn ($file) => $file->getFilename())
        ->sort()
        ->values()
        ->all();

    expect($eventFiles)->toBe(['TestBroadcast.php'])
        ->and(is_dir(app_path('Notifications')))->toBeFalse()
        ->and(is_dir(app_path('Domain/Chat')))->toBeFalse();

    $channelSource = File::get(base_path('routes/channels.php'));

    expect($channelSource)
        ->toContain("Broadcast::channel('test.{userId}'")
        ->not->toContain('chat')
        ->not->toContain('notification');

    configureReverbBroadcastInfrastructure();

    Artisan::call('channel:list');
    $channelList = Artisan::output();

    expect($channelList)
        ->toContain('test.{userId}')
        ->not->toContain('chat')
        ->not->toContain('notification');

    $businessBroadcastRoutes = collect(Route::getRoutes()->getRoutes())
        ->filter(fn ($route) => str_starts_with($route->uri(), 'api/chat')
            || str_starts_with($route->uri(), 'api/notifications'))
        ->values();

    expect($businessBroadcastRoutes)->toBeEmpty();
});
