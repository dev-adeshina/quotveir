<?php

namespace App\Console\Commands;

use App\Exceptions\TransactionalMailException;
use App\Mail\TransactionalMailer;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;
use InvalidArgumentException;

#[Signature('mail:verify {recipient : The email address that should receive the verification message}')]
#[Description('Send a generic transactional verification email through the configured mail transport')]
class VerifyMailCommand extends Command
{
    public const VERIFICATION_SUBJECT = 'Quotveir mail verification';

    public const VERIFICATION_BODY = 'This is a generic transactional message used to verify the Quotveir email transport.';

    /**
     * Execute the console command.
     */
    public function handle(TransactionalMailer $mailer): int
    {
        $recipient = trim((string) $this->argument('recipient'));

        try {
            $messageId = $mailer->send($recipient, self::VERIFICATION_SUBJECT, self::VERIFICATION_BODY);
        } catch (InvalidArgumentException) {
            $this->components->error('The recipient email address is invalid.');

            return self::FAILURE;
        } catch (TransactionalMailException) {
            $this->persistResult($recipient, 'failed');
            $this->components->error('The verification email could not be sent. Check the mail configuration and provider status.');

            return self::FAILURE;
        }

        $this->persistResult($recipient, 'sent', $messageId);
        $this->components->info("Verification email accepted by the mail provider for {$recipient}.");

        return self::SUCCESS;
    }

    public static function resultCacheKey(): string
    {
        return 'mail-verification:result';
    }

    private function persistResult(string $recipient, string $status, ?string $messageId = null): void
    {
        Cache::put(self::resultCacheKey(), [
            'status' => $status,
            'recipient_hash' => hash('sha256', mb_strtolower(trim($recipient))),
            'message_id' => $messageId,
            'recorded_at' => now()->toIso8601String(),
        ], now()->addDay());
    }
}
