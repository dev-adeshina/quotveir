<?php

namespace App\Console\Commands;

use Illuminate\Queue\Console\WorkCommand as BaseWorkCommand;
use Illuminate\Queue\WorkerOptions;
use Symfony\Component\Console\Attribute\AsCommand;

#[AsCommand(name: 'queue:work')]
class QueueWorkCommand extends BaseWorkCommand
{
    /**
     * Run the worker with the configured worker name.
     */
    protected function runWorker($connection, $queue)
    {
        $defaults = (array) config('queue.worker', []);

        return $this->worker
            ->setName((string) $this->configuredOption('name', $defaults['name'] ?? 'default'))
            ->setCache($this->cache)
            ->{$this->option('once') ? 'runNextJob' : 'daemon'}(
                $connection, $queue, $this->gatherWorkerOptions()
            );
    }

    /**
     * Gather the worker options using environment-driven defaults from config.
     */
    protected function gatherWorkerOptions(): WorkerOptions
    {
        $defaults = (array) config('queue.worker', []);
        $backoff = $this->configuredOption('backoff', $defaults['backoff'] ?? '0');
        $delay = (int) $this->option('delay');

        return new WorkerOptions(
            name: (string) $this->configuredOption('name', $defaults['name'] ?? 'default'),
            backoff: $this->applyBackoffDelay($backoff, $delay),
            memory: $this->configuredOption('memory', $defaults['memory'] ?? 128),
            timeout: (int) $this->configuredOption('timeout', $defaults['timeout'] ?? 60),
            sleep: (int) $this->configuredOption('sleep', $defaults['sleep'] ?? 3),
            maxTries: (int) $this->configuredOption('tries', $defaults['tries'] ?? 1),
            force: (bool) $this->option('force'),
            stopWhenEmpty: (bool) $this->option('stop-when-empty'),
            maxJobs: (int) $this->configuredOption('max-jobs', $defaults['max_jobs'] ?? 0),
            maxTime: (int) $this->configuredOption('max-time', $defaults['max_time'] ?? 0),
            rest: (int) $this->configuredOption('rest', $defaults['rest'] ?? 0),
            stopWhenEmptyFor: (int) $this->option('stop-when-empty-for'),
        );
    }

    /**
     * Determine if an explicit command-line option was provided.
     */
    protected function configuredOption(string $name, mixed $default): mixed
    {
        if ($this->input->hasParameterOption('--'.$name)) {
            return $this->option($name);
        }

        return $default;
    }

    /**
     * Apply the deprecated delay option as a lower bound for each backoff entry.
     */
    protected function applyBackoffDelay(mixed $backoff, int $delay): mixed
    {
        $values = explode(',', (string) $backoff);

        if ($delay <= 0) {
            return $backoff;
        }

        return implode(',', array_map(
            fn (string $seconds): string => (string) max((int) trim($seconds), $delay),
            $values,
        ));
    }
}
