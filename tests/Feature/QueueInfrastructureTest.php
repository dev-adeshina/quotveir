<?php

use App\Console\Commands\QueueWorkCommand;
use App\Jobs\VerifyQueueJob;
use App\Jobs\VerifyScheduledTaskJob;
use Illuminate\Queue\Worker;
use Illuminate\Queue\WorkerOptions;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

test('uses environment-driven queue, worker, and failed-job configuration', function () {
    expect(config('queue.connections.database.driver'))->toBe('database');
    expect(config('queue.connections.database.table'))->toBe('jobs');
    expect(config('queue.connections.database.queue'))->toBe('default');
    expect(config('queue.connections.database.retry_after'))->toBe(90);
    expect(config('queue.failed.driver'))->toBe('database-uuids');
    expect(config('queue.failed.database'))->toBe(config('database.default'));
    expect(config('queue.failed.table'))->toBe('failed_jobs');

    expect(config('queue.worker'))->toMatchArray([
        'name' => 'default',
        'tries' => 3,
        'backoff' => '10,30',
        'timeout' => 60,
        'sleep' => 3,
        'max_jobs' => 0,
        'max_time' => 0,
        'memory' => 128,
        'rest' => 0,
    ]);

    expect(config('queue.worker.timeout'))->toBeLessThan(config('queue.connections.database.retry_after'));

    $environmentExample = File::get(base_path('.env.example'));

    foreach ([
        'QUEUE_CONNECTION=database',
        'DB_QUEUE_CONNECTION=',
        'DB_QUEUE_TABLE=jobs',
        'DB_QUEUE=default',
        'DB_QUEUE_RETRY_AFTER=90',
        'QUEUE_FAILED_DRIVER=database-uuids',
        'QUEUE_FAILED_CONNECTION=',
        'QUEUE_FAILED_TABLE=failed_jobs',
        'QUEUE_WORKER_NAME=default',
        'QUEUE_WORKER_TRIES=3',
        'QUEUE_WORKER_BACKOFF=10,30',
        'QUEUE_WORKER_TIMEOUT=60',
        'QUEUE_WORKER_SLEEP=3',
        'QUEUE_WORKER_MAX_JOBS=0',
        'QUEUE_WORKER_MAX_TIME=0',
        'QUEUE_WORKER_MEMORY=128',
        'QUEUE_WORKER_REST=0',
    ] as $environmentLine) {
        expect($environmentExample)->toContain($environmentLine);
    }
});

test('queue work command uses configured worker defaults', function () {
    $options = captureQueueWorkOptions($this, [
        'name' => 'configured-worker',
        'tries' => 4,
        'backoff' => '15,45',
        'timeout' => 45,
        'sleep' => 2,
        'max_jobs' => 100,
        'max_time' => 300,
        'memory' => 256,
        'rest' => 1,
    ]);

    expect($options->name)->toBe('configured-worker');
    expect($options->maxTries)->toBe(4);
    expect($options->backoff)->toBe('15,45');
    expect($options->timeout)->toBe(45);
    expect($options->sleep)->toBe(2);
    expect($options->maxJobs)->toBe(100);
    expect($options->maxTime)->toBe(300);
    expect($options->memory)->toBe(256);
    expect($options->rest)->toBe(1);
});

test('explicit queue work options override configured defaults', function () {
    $options = captureQueueWorkOptions($this, [
        'name' => 'configured-worker',
        'tries' => 4,
        'backoff' => '15,45',
        'timeout' => 45,
        'sleep' => 2,
        'max_jobs' => 100,
        'max_time' => 300,
        'memory' => 256,
        'rest' => 1,
    ], [
        '--name' => 'cli-worker',
        '--tries' => 9,
        '--backoff' => '3,6',
        '--timeout' => 12,
        '--sleep' => 0,
        '--max-jobs' => 5,
        '--max-time' => 60,
        '--memory' => 512,
        '--rest' => 3,
    ]);

    expect($options->name)->toBe('cli-worker');
    expect($options->maxTries)->toBe(9);
    expect($options->backoff)->toBe('3,6');
    expect($options->timeout)->toBe(12);
    expect($options->sleep)->toBe(0);
    expect($options->maxJobs)->toBe(5);
    expect($options->maxTime)->toBe(60);
    expect($options->memory)->toBe(512);
    expect($options->rest)->toBe(3);
});

test('dispatches and processes the verification job with a persisted result', function () {
    config([
        'queue.default' => 'database',
        'cache.default' => 'database',
        'queue.worker.tries' => 4,
        'queue.worker.backoff' => '15,45',
        'queue.worker.timeout' => 45,
        'queue.worker.sleep' => 0,
    ]);

    VerifyQueueJob::dispatch('happy_path');

    $queuedJob = DB::table('jobs')->first();

    expect($queuedJob)->not->toBeNull();
    expect($queuedJob->queue)->toBe('default');
    expect($queuedJob->attempts)->toBe(0);

    $payload = json_decode($queuedJob->payload, true);

    expect($payload['displayName'])->toBe(VerifyQueueJob::class);
    expect($payload['maxTries'])->toBe(4);
    expect($payload['backoff'])->toBe('15,45');
    expect($payload['timeout'])->toBe(45);

    $this->artisan('queue:work', ['--once' => true])->assertExitCode(0);

    expect(DB::table('jobs')->count())->toBe(0);
    expect(DB::table('failed_jobs')->count())->toBe(0);

    $result = Cache::get(VerifyQueueJob::resultCacheKey('happy_path'));

    expect($result)->toBeArray();
    expect($result['marker'])->toBe('happy_path');
    expect($result['attempts'])->toBe(1);
    expect($result['connection'])->toBe('database');
    expect($result['queue'])->toBe('default');
    expect($result['processed_at'])->toBeString();
    expect(DB::table('cache')->where('key', 'like', '%queue-verification%')->count())->toBe(1);
});

test('processes duplicate verification jobs idempotently', function () {
    config([
        'queue.default' => 'database',
        'cache.default' => 'database',
        'queue.worker.sleep' => 0,
    ]);

    VerifyQueueJob::dispatch('duplicate_marker');
    VerifyQueueJob::dispatch('duplicate_marker');

    expect(DB::table('jobs')->count())->toBe(2);

    $this->artisan('queue:work', ['--once' => true])->assertExitCode(0);
    $this->artisan('queue:work', ['--once' => true])->assertExitCode(0);

    expect(DB::table('jobs')->count())->toBe(0);
    expect(DB::table('failed_jobs')->count())->toBe(0);
    expect(Cache::get(VerifyQueueJob::resultCacheKey('duplicate_marker'))['marker'])->toBe('duplicate_marker');
    expect(DB::table('cache')->where('key', 'like', '%queue-verification%')->count())->toBe(1);
});

test('rejects invalid verification markers', function (string $marker) {
    expect(fn () => new VerifyQueueJob($marker))->toThrow(InvalidArgumentException::class);
})->with([
    'empty' => '',
    'whitespace' => '   ',
    'too long' => str_repeat('a', 65),
    'contains a space' => 'invalid marker',
    'contains a slash' => 'invalid/marker',
]);

test('accepts boundary marker and clamps non-positive worker limits', function () {
    config([
        'queue.worker.tries' => 0,
        'queue.worker.backoff' => '0',
        'queue.worker.timeout' => 0,
    ]);

    $marker = str_repeat('a', 64);
    $job = new VerifyQueueJob("  {$marker}  ");

    expect($job->marker)->toBe($marker);
    expect($job->tries)->toBe(1);
    expect($job->backoff)->toBe([0]);
    expect($job->timeout)->toBe(1);
});

test('rejects invalid configured backoff values', function (mixed $backoff) {
    config(['queue.worker.backoff' => $backoff]);

    expect(fn () => new VerifyQueueJob('invalid_backoff'))->toThrow(InvalidArgumentException::class);
})->with([
    ['10,abc'],
    ['-1'],
    [''],
    [[]],
]);

test('retries a failing job with configured backoff and records permanent failure', function () {
    config([
        'queue.default' => 'database',
        'cache.default' => 'database',
        'queue.worker.tries' => 3,
        'queue.worker.backoff' => '10,30',
        'queue.worker.timeout' => 30,
        'queue.worker.sleep' => 0,
    ]);

    $marker = 'retry_marker';
    Cache::put(VerifyQueueJob::failureFlagCacheKey($marker), true, now()->addHour());

    $startedAt = Carbon::now()->startOfSecond();
    $this->travelTo($startedAt);

    VerifyQueueJob::dispatch($marker);

    $this->artisan('queue:work', ['--once' => true])->assertExitCode(0);

    $queuedJob = DB::table('jobs')->first();

    expect($queuedJob)->not->toBeNull();
    expect($queuedJob->attempts)->toBe(1);
    expect($queuedJob->reserved_at)->toBeNull();
    expect($queuedJob->available_at)->toBe($startedAt->getTimestamp() + 10);
    expect(DB::table('failed_jobs')->count())->toBe(0);
    expect(Cache::has(VerifyQueueJob::resultCacheKey($marker)))->toBeFalse();

    $this->travelTo($startedAt->copy()->addSeconds(9));
    $this->artisan('queue:work', ['--once' => true])->assertExitCode(0);

    expect(DB::table('jobs')->first()->attempts)->toBe(1);

    $this->travelTo($startedAt->copy()->addSeconds(10));
    $this->artisan('queue:work', ['--once' => true])->assertExitCode(0);

    $queuedJob = DB::table('jobs')->first();

    expect($queuedJob->attempts)->toBe(2);
    expect($queuedJob->available_at)->toBe($startedAt->copy()->addSeconds(10)->getTimestamp() + 30);
    expect(DB::table('failed_jobs')->count())->toBe(0);

    $this->travelTo($startedAt->copy()->addSeconds(40));
    $this->artisan('queue:work', ['--once' => true])->assertExitCode(0);

    expect(DB::table('jobs')->count())->toBe(0);
    expect(DB::table('failed_jobs')->count())->toBe(1);

    $failedJob = DB::table('failed_jobs')->first();

    expect($failedJob->connection)->toBe('database');
    expect($failedJob->queue)->toBe('default');
    expect(json_decode($failedJob->payload, true)['displayName'])->toBe(VerifyQueueJob::class);
    expect($failedJob->exception)->toContain('failed intentionally');

    $failureResult = Cache::get(VerifyQueueJob::failedResultCacheKey($marker));

    expect($failureResult)->toBeArray();
    expect($failureResult['attempts'])->toBe(3);
    expect($failureResult['exception'])->toContain('failed intentionally');

    Cache::forget(VerifyQueueJob::failureFlagCacheKey($marker));

    $this->artisan('queue:retry', ['id' => [$failedJob->uuid]])->assertExitCode(0);

    expect(DB::table('failed_jobs')->count())->toBe(0);
    expect(DB::table('jobs')->count())->toBe(1);
    expect(DB::table('jobs')->first()->attempts)->toBe(0);

    $this->artisan('queue:work', ['--once' => true])->assertExitCode(0);

    expect(DB::table('jobs')->count())->toBe(0);
    expect(DB::table('failed_jobs')->count())->toBe(0);
    expect(Cache::get(VerifyQueueJob::resultCacheKey($marker))['marker'])->toBe($marker);

    $this->artisan('queue:retry', ['id' => [$failedJob->uuid]])->assertExitCode(0);

    expect(DB::table('jobs')->count())->toBe(0);
    expect(DB::table('failed_jobs')->count())->toBe(0);
});

test('retry operations are console-only and not exposed over HTTP', function () {
    $queueRoutes = collect(Route::getRoutes()->getRoutes())
        ->filter(fn ($route) => str_contains($route->uri(), 'queue'));

    expect($queueRoutes)->toBeEmpty();

    $this->post('/queue/retry')->assertNotFound();
    $this->post('/queue/work')->assertNotFound();
});

test('includes only the harmless queue verification job', function () {
    $jobClasses = collect(File::files(app_path('Jobs')))
        ->map(fn ($file) => 'App\\Jobs\\'.$file->getFilenameWithoutExtension())
        ->values()
        ->all();

    expect($jobClasses)->toBe([VerifyQueueJob::class, VerifyScheduledTaskJob::class]);
    expect(is_dir(app_path('Notifications')))->toBeFalse();
});

/**
 * @param  array<string, mixed>  $workerConfig
 * @param  array<string, mixed>  $parameters
 */
function captureQueueWorkOptions(TestCase $test, array $workerConfig, array $parameters = []): WorkerOptions
{
    config(['queue.worker' => array_merge(config('queue.worker'), $workerConfig)]);

    $capturedOptions = null;
    $worker = Mockery::mock(Worker::class);
    $worker->shouldReceive('setName')
        ->once()
        ->with($parameters['--name'] ?? config('queue.worker.name'))
        ->andReturn($worker);
    $worker->shouldReceive('setCache')->once()->andReturn($worker);
    $worker->shouldReceive('runNextJob')
        ->once()
        ->withArgs(function (string $connection, string $queue, WorkerOptions $options) use (&$capturedOptions): bool {
            $capturedOptions = $options;

            return $connection === 'database' && $queue === 'default';
        })
        ->andReturn(0);

    app()->instance(QueueWorkCommand::class, new QueueWorkCommand($worker, app('cache.store')));

    $test->artisan('queue:work', array_merge([
        'connection' => 'database',
        '--once' => true,
    ], $parameters))->assertExitCode(0);

    expect($capturedOptions)->toBeInstanceOf(WorkerOptions::class);

    return $capturedOptions;
}
