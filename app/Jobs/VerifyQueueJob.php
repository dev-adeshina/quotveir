<?php

namespace App\Jobs;

use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Cache;

class VerifyQueueJob implements ShouldQueue
{
    use Queueable;

    public string $marker;

    public int $tries;

    /**
     * @var array<int, int>
     */
    public array $backoff;

    public int $timeout;

    /**
     * @throws \InvalidArgumentException
     */
    public function __construct(string $marker)
    {
        $marker = trim($marker);

        if (preg_match('/^[A-Za-z0-9._:-]{1,64}$/', $marker) !== 1) {
            throw new \InvalidArgumentException(
                'The queue verification marker must be 1-64 characters using letters, numbers, dots, colons, underscores, or hyphens.',
            );
        }

        $workerConfig = config('queue.worker', []);

        $this->marker = $marker;
        $this->tries = max(1, (int) ($workerConfig['tries'] ?? 3));
        $this->backoff = self::parseBackoff($workerConfig['backoff'] ?? '10,30');
        $this->timeout = max(1, (int) ($workerConfig['timeout'] ?? 60));
    }

    public function handle(): void
    {
        if (Cache::has(self::failureFlagCacheKey($this->marker))) {
            throw new \RuntimeException("Queue verification job [{$this->marker}] failed intentionally.");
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
        return "queue-verification:{$marker}:result";
    }

    public static function failedResultCacheKey(string $marker): string
    {
        return "queue-verification:{$marker}:failed";
    }

    public static function failureFlagCacheKey(string $marker): string
    {
        return "queue-verification:{$marker}:fail";
    }

    /**
     * @return array<int, int>
     *
     * @throws \InvalidArgumentException
     */
    private static function parseBackoff(mixed $backoff): array
    {
        $segments = is_array($backoff) ? $backoff : explode(',', (string) $backoff);
        $parsed = [];

        foreach ($segments as $segment) {
            $seconds = trim((string) $segment);

            if ($seconds === '' || ! ctype_digit($seconds)) {
                throw new \InvalidArgumentException('Queue worker backoff values must be non-negative integers.');
            }

            $parsed[] = (int) $seconds;
        }

        if ($parsed === []) {
            throw new \InvalidArgumentException('Queue worker backoff must contain at least one value.');
        }

        return $parsed;
    }
}
