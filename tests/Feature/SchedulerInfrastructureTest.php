<?php

use App\Console\Commands\QueueWorkCommand;
use App\Console\Commands\VerifyMailCommand;
use App\Jobs\VerifyQueueJob;
use App\Jobs\VerifyScheduledTaskJob;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Route;

test('configures environment-driven application and scheduler timezones', function () {
    expect(config('app.timezone'))->toBe('UTC')
        ->and(config('app.schedule_timezone'))->toBe('UTC');

    $environmentExample = File::get(base_path('.env.example'));

    expect($environmentExample)
        ->toContain("APP_TIMEZONE=UTC\n")
        ->toContain("SCHEDULE_TIMEZONE=UTC\n");
});

test('schedules only the harmless verification job to run daily at midnight', function () {
    $exitCode = Artisan::call('schedule:list', ['--json' => true]);
    $events = json_decode(trim(Artisan::output()), true);

    expect($exitCode)->toBe(0);
    expect($events)->toHaveCount(1);

    expect($events[0])->toMatchArray([
        'expression' => '0 0 * * *',
        'command' => VerifyScheduledTaskJob::class,
        'description' => VerifyScheduledTaskJob::class,
        'timezone' => 'UTC',
        'repeat_seconds' => null,
        'on_one_server' => false,
    ]);
});

test('executes the scheduled task at the intended time and processes its queued job', function () {
    config([
        'app.timezone' => 'UTC',
        'app.schedule_timezone' => 'UTC',
        'queue.default' => 'database',
        'cache.default' => 'database',
        'queue.worker.sleep' => 0,
    ]);

    $this->travelTo(Carbon::parse('2026-01-15 23:59:59', 'UTC'));
    $this->artisan('schedule:run', ['--whisper' => true])->assertExitCode(0);

    expect(DB::table('jobs')->count())->toBe(0);
    expect(Cache::has(VerifyScheduledTaskJob::resultCacheKey(VerifyScheduledTaskJob::SCHEDULE_MARKER)))->toBeFalse();

    $this->travelTo(Carbon::parse('2026-01-16 00:00:00', 'UTC'));
    $this->artisan('schedule:run', ['--whisper' => true])->assertExitCode(0);

    $queuedJob = DB::table('jobs')->first();

    expect($queuedJob)->not->toBeNull();
    expect($queuedJob->queue)->toBe('default');
    expect(json_decode($queuedJob->payload, true)['displayName'])->toBe(VerifyScheduledTaskJob::class);

    $this->artisan('queue:work', ['--once' => true])->assertExitCode(0);

    expect(DB::table('jobs')->count())->toBe(0);
    expect(DB::table('failed_jobs')->count())->toBe(0);

    $result = Cache::get(VerifyScheduledTaskJob::resultCacheKey(VerifyScheduledTaskJob::SCHEDULE_MARKER));

    expect($result)->toBeArray();
    expect($result['marker'])->toBe(VerifyScheduledTaskJob::SCHEDULE_MARKER);
    expect($result['attempts'])->toBe(1);
    expect($result['connection'])->toBe('database');
    expect($result['queue'])->toBe('default');
    expect($result['processed_at'])->toBeString();
    expect(DB::table('cache')->where('key', 'like', '%scheduler-verification%')->count())->toBe(1);

    $this->travelTo(Carbon::parse('2026-01-16 00:01:00', 'UTC'));
    $this->artisan('schedule:run', ['--whisper' => true])->assertExitCode(0);

    expect(DB::table('jobs')->count())->toBe(0);

    $this->travelTo(Carbon::parse('2026-01-17 00:00:00', 'UTC'));
    $this->artisan('schedule:run', ['--whisper' => true])->assertExitCode(0);

    expect(DB::table('jobs')->count())->toBe(1);
});

test('evaluates the scheduled time in the configured schedule timezone across daylight saving changes', function () {
    config([
        'app.timezone' => 'America/New_York',
        'app.schedule_timezone' => 'America/New_York',
        'queue.default' => 'database',
        'cache.default' => 'database',
        'queue.worker.sleep' => 0,
    ]);

    $this->travelTo(Carbon::parse('2026-01-15 04:59:00', 'UTC'));
    $this->artisan('schedule:run', ['--whisper' => true])->assertExitCode(0);

    expect(DB::table('jobs')->count())->toBe(0);

    $this->travelTo(Carbon::parse('2026-01-15 05:00:00', 'UTC'));
    $this->artisan('schedule:run', ['--whisper' => true])->assertExitCode(0);

    expect(DB::table('jobs')->count())->toBe(1);

    $this->travelTo(Carbon::parse('2026-07-15 03:59:00', 'UTC'));
    $this->artisan('schedule:run', ['--whisper' => true])->assertExitCode(0);

    expect(DB::table('jobs')->count())->toBe(1);

    $this->travelTo(Carbon::parse('2026-07-15 04:00:00', 'UTC'));
    $this->artisan('schedule:run', ['--whisper' => true])->assertExitCode(0);

    expect(DB::table('jobs')->count())->toBe(2);
});

test('rejects invalid scheduled task verification markers', function (string $marker) {
    expect(fn () => new VerifyScheduledTaskJob($marker))->toThrow(InvalidArgumentException::class);
})->with([
    'empty' => '',
    'whitespace' => '   ',
    'too long' => str_repeat('a', 65),
    'contains a space' => 'invalid marker',
    'contains a slash' => 'invalid/marker',
]);

test('accepts boundary scheduled task verification markers', function () {
    $maximumMarker = str_repeat('a', 64);

    expect((new VerifyScheduledTaskJob("  {$maximumMarker}  "))->marker)->toBe($maximumMarker)
        ->and((new VerifyScheduledTaskJob('x'))->marker)->toBe('x')
        ->and((new VerifyScheduledTaskJob('Task:verify-1.0_ok'))->marker)->toBe('Task:verify-1.0_ok');
});

test('processes duplicate scheduled verification jobs idempotently', function () {
    config([
        'queue.default' => 'database',
        'cache.default' => 'database',
        'queue.worker.sleep' => 0,
    ]);

    $marker = 'duplicate_scheduled_marker';

    VerifyScheduledTaskJob::dispatch($marker);
    VerifyScheduledTaskJob::dispatch($marker);

    expect(DB::table('jobs')->count())->toBe(2);

    $this->artisan('queue:work', ['--once' => true])->assertExitCode(0);
    $this->artisan('queue:work', ['--once' => true])->assertExitCode(0);

    expect(DB::table('jobs')->count())->toBe(0);
    expect(DB::table('failed_jobs')->count())->toBe(0);
    expect(Cache::get(VerifyScheduledTaskJob::resultCacheKey($marker))['marker'])->toBe($marker);
    expect(DB::table('cache')->where('key', 'like', '%scheduler-verification%')->count())->toBe(1);
});

test('records failed scheduled verification jobs safely and supports retry', function () {
    config([
        'queue.default' => 'database',
        'cache.default' => 'database',
        'queue.worker.tries' => 1,
        'queue.worker.backoff' => '0',
        'queue.worker.timeout' => 30,
        'queue.worker.sleep' => 0,
    ]);

    $marker = 'retry_scheduled_marker';

    Cache::put(VerifyScheduledTaskJob::failureFlagCacheKey($marker), true, now()->addHour());

    VerifyScheduledTaskJob::dispatch($marker);
    $this->artisan('queue:work', ['--once' => true])->assertExitCode(0);

    expect(DB::table('jobs')->count())->toBe(0);
    expect(DB::table('failed_jobs')->count())->toBe(1);
    expect(Cache::has(VerifyScheduledTaskJob::resultCacheKey($marker)))->toBeFalse();

    $failureResult = Cache::get(VerifyScheduledTaskJob::failedResultCacheKey($marker));

    expect($failureResult)->toBeArray();
    expect($failureResult['marker'])->toBe($marker);
    expect($failureResult['attempts'])->toBe(1);
    expect($failureResult['exception'])->toContain('failed intentionally');
    expect($failureResult['failed_at'])->toBeString();

    $failedJob = DB::table('failed_jobs')->first();

    expect($failedJob)->not->toBeNull();
    expect(json_decode($failedJob->payload, true)['displayName'])->toBe(VerifyScheduledTaskJob::class);

    Cache::forget(VerifyScheduledTaskJob::failureFlagCacheKey($marker));

    $this->artisan('queue:retry', ['id' => [$failedJob->uuid]])->assertExitCode(0);
    $this->artisan('queue:work', ['--once' => true])->assertExitCode(0);

    expect(DB::table('failed_jobs')->count())->toBe(0);
    expect(DB::table('jobs')->count())->toBe(0);
    expect(Cache::get(VerifyScheduledTaskJob::resultCacheKey($marker))['marker'])->toBe($marker);
});

test('keeps scheduler verification console-only and excludes business automation', function () {
    $schedulerRoutes = collect(Route::getRoutes()->getRoutes())
        ->filter(fn ($route) => str_contains($route->uri(), 'schedule'))
        ->values();

    expect($schedulerRoutes)->toBeEmpty();

    $user = User::factory()->create();

    $this->get('/schedule')->assertNotFound();
    $this->post('/schedule/run')->assertNotFound();
    $this->post('/schedule/verify')->assertNotFound();
    $this->actingAs($user)->get('/schedule')->assertNotFound();
    $this->actingAs($user)->post('/schedule/run')->assertNotFound();

    $jobClasses = collect(File::files(app_path('Jobs')))
        ->map(fn ($file) => 'App\\Jobs\\'.$file->getFilenameWithoutExtension())
        ->sort()
        ->values()
        ->all();

    expect($jobClasses)->toBe([VerifyQueueJob::class, VerifyScheduledTaskJob::class]);

    $commandClasses = collect(File::files(app_path('Console/Commands')))
        ->map(fn ($file) => 'App\\Console\\Commands\\'.$file->getFilenameWithoutExtension())
        ->sort()
        ->values()
        ->all();

    expect($commandClasses)->toBe([QueueWorkCommand::class, VerifyMailCommand::class]);
    expect(is_dir(app_path('Notifications')))->toBeFalse();
});
