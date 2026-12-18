<?php

namespace App\Jobs;

use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Cache;

class VerifyScheduledTaskJob implements ShouldQueue
{
    use Queueable;

    public const SCHEDULE_MARKER = 'scheduled-verification';

    public const SCHEDULE_TIME = '00:00';

    public string $marker;

    /**
     * @throws \InvalidArgumentException
     */
    public function __construct(string $marker)
    {
        $marker = trim($marker);

        if (preg_match('/^[A-Za-z0-9._:-]{1,64}$/', $marker) !== 1) {
            throw new \InvalidArgumentException(
                'The scheduled task verification marker must be 1-64 characters using letters, numbers, dots, colons, underscores, or hyphens.',
            );
        }

        $this->marker = $marker;
    }

    public function handle(): void
    {
        if (Cache::has(self::failureFlagCacheKey($this->marker))) {
            throw new \RuntimeException("Scheduled task verification job [{$this->marker}] failed intentionally.");
        }

        Cache::put(self::resultCacheKey($this->marker), [
            'marker' => $this->marker,
            'attempts' => $this->attempts(),
            'connection' => $this->job?->getConnectionName(),
            'queue' => $this->job?->getQueue(),
            'processed_at' => now()->toIso8601String(),
        ], now()->addDay());
    }

    public function failed(?\Throwable $exception = null): void
    {
        Cache::put(self::failedResultCacheKey($this->marker), [
            'marker' => $this->marker,
            'attempts' => $this->attempts(),
            'exception' => $exception?->getMessage(),
            'failed_at' => now()->toIso8601String(),
        ], now()->addDay());
    }

    public static function resultCacheKey(string $marker): string
    {
        return "scheduler-verification:{$marker}:result";
    }

    public static function failedResultCacheKey(string $marker): string
    {
        return "scheduler-verification:{$marker}:failed";
    }

    public static function failureFlagCacheKey(string $marker): string
    {
        return "scheduler-verification:{$marker}:fail";
    }
}
