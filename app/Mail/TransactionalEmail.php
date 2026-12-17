<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use InvalidArgumentException;

class TransactionalEmail extends Mailable
{
    use Queueable, SerializesModels;

    public const MAX_SUBJECT_LENGTH = 255;

    public const MAX_BODY_LENGTH = 100000;

    public readonly string $mailSubject;

    public readonly string $mailBody;

    /**
     * @throws InvalidArgumentException
     */
    public function __construct(string $mailSubject, string $mailBody)
    {
        if (preg_match('/[\x00-\x1F\x7F]/', $mailSubject) === 1) {
            throw new InvalidArgumentException('The email subject must not contain control characters.');
        }

        $mailSubject = trim($mailSubject);

        if ($mailSubject === '' || mb_strlen($mailSubject) > self::MAX_SUBJECT_LENGTH) {
            throw new InvalidArgumentException(
                'The email subject must be 1-'.self::MAX_SUBJECT_LENGTH.' characters.',
            );
        }

        $mailBody = trim($mailBody);

        if ($mailBody === '' || mb_strlen($mailBody) > self::MAX_BODY_LENGTH) {
            throw new InvalidArgumentException(
                'The email body must be 1-'.self::MAX_BODY_LENGTH.' characters.',
            );
        }

        $this->mailSubject = $mailSubject;
        $this->mailBody = $mailBody;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: $this->mailSubject,
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'mail.transactional',
            text: 'mail.transactional-text',
            with: [
                'mailSubject' => $this->mailSubject,
                'mailBody' => $this->mailBody,
            ],
        );
    }

    /**
     * Get the attachments for the message.
     *
     * @return array<int, Attachment>
     */
    public function attachments(): array
    {
        return [];
    }
}
