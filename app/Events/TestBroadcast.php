<?php

namespace App\Events;

use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class TestBroadcast implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public const MAXIMUM_MESSAGE_LENGTH = 280;

    public string $message;

    public function __construct(public int $userId, string $message)
    {
        if ($userId < 1) {
            throw new \InvalidArgumentException('The broadcast recipient user ID must be a positive integer.');
        }

        $message = trim($message);
        $length = mb_strlen($message);

        if ($length === 0 || $length > self::MAXIMUM_MESSAGE_LENGTH) {
            throw new \InvalidArgumentException(
                'The test broadcast message must be between 1 and '.self::MAXIMUM_MESSAGE_LENGTH.' characters.',
            );
        }

        $this->message = $message;
    }

    /**
     * @return array<int, PrivateChannel>
     */
    public function broadcastOn(): array
    {
        return [new PrivateChannel('test.'.$this->userId)];
    }

    public function broadcastAs(): string
    {
        return 'test.broadcast';
    }

    /**
     * @return array{message: string}
     */
    public function broadcastWith(): array
    {
        return ['message' => $this->message];
    }
}
