<?php

namespace App\Mail;

use App\Exceptions\TransactionalMailException;
use Illuminate\Contracts\Mail\Factory as MailFactory;
use InvalidArgumentException;
use Symfony\Component\Mime\Address;
use Symfony\Component\Mime\Exception\InvalidArgumentException as SymfonyInvalidArgumentException;
use Symfony\Component\Mime\Exception\RfcComplianceException;
use Throwable;

class TransactionalMailer
{
    public const MAX_RECIPIENT_LENGTH = 254;

    public function __construct(private readonly MailFactory $mailFactory) {}

    /**
     * @throws InvalidArgumentException
     * @throws TransactionalMailException
     */
    public function send(string $recipient, string $subject, string $body): ?string
    {
        $recipient = $this->normalizeRecipient($recipient);
        $email = new TransactionalEmail($subject, $body);

        try {
            $sentMessage = $this->mailFactory->mailer()->to($recipient)->send($email);
        } catch (Throwable) {
            throw new TransactionalMailException('The transactional email could not be sent.');
        }

        return $sentMessage?->getMessageId();
    }

    /**
     * @throws InvalidArgumentException
     */
    private function normalizeRecipient(string $recipient): string
    {
        $recipient = trim($recipient);

        if ($recipient === ''
            || strlen($recipient) > self::MAX_RECIPIENT_LENGTH
            || preg_match('/[\x00-\x1F\x7F]/', $recipient) === 1
            || filter_var($recipient, FILTER_VALIDATE_EMAIL) === false) {
            throw new InvalidArgumentException('The recipient email address must be a valid email address.');
        }

        try {
            new Address($recipient);
        } catch (RfcComplianceException|SymfonyInvalidArgumentException) {
            throw new InvalidArgumentException('The recipient email address must be a valid email address.');
        }

        return $recipient;
    }
}
