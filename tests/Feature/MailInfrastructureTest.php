<?php

use App\Console\Commands\VerifyMailCommand;
use App\Exceptions\TransactionalMailException;
use App\Mail\TransactionalEmail;
use App\Mail\TransactionalMailer;
use Illuminate\Mail\Transport\ResendTransport;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Route;
use Resend\Contracts\Client as ResendClient;
use Resend\Email as ResendEmail;

test('configures resend credentials and sender without committing secrets', function () {
    $environmentExample = File::get(base_path('.env.example'));

    expect($environmentExample)
        ->toContain('MAIL_MAILER=resend')
        ->toContain('MAIL_FROM_ADDRESS="no-reply@quotveir.test"')
        ->toContain('MAIL_FROM_NAME="${APP_NAME}"')
        ->toMatch('/^RESEND_API_KEY=\s*$/m');

    expect(config('mail.mailers.resend.transport'))->toBe('resend');

    config([
        'mail.default' => 'resend',
        'mail.mailers.resend.transport' => 'resend',
        'services.resend.key' => 'test-resend-key',
    ]);
    app('mail.manager')->forgetMailers();

    $transport = app('mail.manager')->mailer('resend')->getSymfonyTransport();

    expect($transport)->toBeInstanceOf(ResendTransport::class);
    expect((string) $transport)->toBe('resend');
});

test('sends a generic transactional email through resend with the configured sender', function () {
    $client = new FakeResendClient;
    configureFakeResendTransport($client);

    $messageId = app(TransactionalMailer::class)->send(
        'recipient@example.com',
        'Transactional subject',
        "Line one <script>alert('x')</script>\nLine two",
    );

    expect($messageId)->toBe('resend-message-1');
    expect($client->sent)->toHaveCount(1);

    $payload = $client->sent[0];

    expect($payload['from'])->toContain('no-reply@quotveir.test');
    expect($payload['to'])->toBe(['recipient@example.com']);
    expect($payload['subject'])->toBe('Transactional subject');
    expect($payload['html'])
        ->toContain('Line one &lt;script&gt;')
        ->toContain('<br')
        ->toContain('Line two')
        ->not->toContain('<script>');
    expect($payload['text'])
        ->toContain("Line one <script>alert('x')</script>\nLine two");
});

test('verifies a generic email and persists the result', function () {
    config(['cache.default' => 'database']);

    $client = new FakeResendClient;
    configureFakeResendTransport($client);

    $this->artisan('mail:verify', ['recipient' => '  recipient@example.com  '])
        ->expectsOutputToContain('Verification email accepted by the mail provider for recipient@example.com.')
        ->assertExitCode(0);

    expect($client->sent)->toHaveCount(1);
    expect($client->sent[0]['subject'])->toBe(VerifyMailCommand::VERIFICATION_SUBJECT);
    expect($client->sent[0]['text'])->toContain(VerifyMailCommand::VERIFICATION_BODY);

    $result = Cache::get(VerifyMailCommand::resultCacheKey());

    expect($result)->toBeArray();
    expect($result['status'])->toBe('sent');
    expect($result['recipient_hash'])->toBe(hash('sha256', 'recipient@example.com'));
    expect($result['message_id'])->toBe('resend-message-1');
    expect($result['recorded_at'])->toBeString();
    expect(json_encode($result))->not->toContain('recipient@example.com');
    expect(DB::table('cache')->where('key', 'like', '%mail-verification%')->count())->toBe(1);
});

test('wraps provider failures in a safe exception without leaking secrets or recipients', function () {
    $client = new FakeResendClient;
    $client->failure = new RuntimeException('Provider rejected test-resend-secret for recipient@example.com.');
    configureFakeResendTransport($client);

    $exception = null;

    try {
        app(TransactionalMailer::class)->send('recipient@example.com', 'Subject', 'Body');
    } catch (TransactionalMailException $caught) {
        $exception = $caught;
    }

    expect($exception)->toBeInstanceOf(TransactionalMailException::class);
    expect($exception?->getMessage())->toBe('The transactional email could not be sent.');
    expect($exception?->getMessage())
        ->not->toContain('test-resend-secret')
        ->not->toContain('recipient@example.com');
    expect($exception?->getPrevious())->toBeNull();
});

test('handles verification failures safely and supports retry and duplicate runs', function () {
    config(['cache.default' => 'database']);

    $client = new FakeResendClient;
    $secret = 'test-resend-secret';
    $client->failure = new RuntimeException("Provider rejected {$secret} for recipient@example.com.");
    configureFakeResendTransport($client);

    $exitCode = Artisan::call('mail:verify', ['recipient' => 'recipient@example.com']);
    $output = Artisan::output();

    expect($exitCode)->toBe(1);
    expect($output)
        ->toContain('The verification email could not be sent.')
        ->not->toContain($secret)
        ->not->toContain('recipient@example.com');
    expect($client->sent)->toBeEmpty();

    $failedResult = Cache::get(VerifyMailCommand::resultCacheKey());

    expect($failedResult['status'])->toBe('failed');
    expect($failedResult['message_id'])->toBeNull();
    expect(json_encode($failedResult))
        ->not->toContain($secret)
        ->not->toContain('recipient@example.com');
    expect(DB::table('cache')->where('key', 'like', '%mail-verification%')->count())->toBe(1);

    $client->failure = null;

    expect(Artisan::call('mail:verify', ['recipient' => 'recipient@example.com']))->toBe(0);
    expect(Cache::get(VerifyMailCommand::resultCacheKey())['status'])->toBe('sent');
    expect(Cache::get(VerifyMailCommand::resultCacheKey())['message_id'])->toBe('resend-message-1');

    expect(Artisan::call('mail:verify', ['recipient' => 'recipient@example.com']))->toBe(0);
    expect($client->sent)->toHaveCount(2);
    expect(Cache::get(VerifyMailCommand::resultCacheKey())['message_id'])->toBe('resend-message-2');
    expect(DB::table('cache')->where('key', 'like', '%mail-verification%')->count())->toBe(1);
});

test('rejects invalid recipients without sending', function (string $recipient) {
    $client = new FakeResendClient;
    configureFakeResendTransport($client);

    expect(fn () => app(TransactionalMailer::class)->send($recipient, 'Subject', 'Body'))
        ->toThrow(InvalidArgumentException::class);

    expect($client->sent)->toBeEmpty();
})->with([
    'empty' => '',
    'whitespace' => '   ',
    'missing domain' => 'not-an-email',
    'header injection' => "recipient@example.com\r\nBcc: other@example.com",
    'too long' => str_repeat('a', 64).'@'.str_repeat('b', 189).'.com',
]);

test('rejects invalid verification recipients without sending or persisting a result', function () {
    config(['cache.default' => 'database']);

    $client = new FakeResendClient;
    configureFakeResendTransport($client);

    $exitCode = Artisan::call('mail:verify', ['recipient' => 'not-an-email']);
    $output = Artisan::output();

    expect($exitCode)->toBe(1);
    expect($output)
        ->toContain('The recipient email address is invalid.')
        ->not->toContain('not-an-email');
    expect($client->sent)->toBeEmpty();
    expect(Cache::has(VerifyMailCommand::resultCacheKey()))->toBeFalse();
});

test('rejects invalid transactional email content', function (string $subject, string $body) {
    expect(fn () => new TransactionalEmail($subject, $body))->toThrow(InvalidArgumentException::class);
})->with([
    'empty subject' => ['', 'Body'],
    'whitespace subject' => ['   ', 'Body'],
    'subject too long' => [str_repeat('a', 256), 'Body'],
    'subject newline' => ["Subject\nInjected", 'Body'],
    'subject control character' => ["Subject\x00", 'Body'],
    'empty body' => ['Subject', ''],
    'whitespace body' => ['Subject', " \n\t "],
    'body too long' => ['Subject', str_repeat('b', 100001)],
]);

test('accepts boundary content and recipient lengths', function () {
    $subject = str_repeat('s', TransactionalEmail::MAX_SUBJECT_LENGTH);
    $body = str_repeat('b', TransactionalEmail::MAX_BODY_LENGTH);
    $email = new TransactionalEmail("  {$subject}  ", "  {$body}  ");

    expect($email->mailSubject)->toBe($subject);
    expect($email->mailBody)->toBe($body);
    expect($email->envelope()->subject)->toBe($subject);

    $recipient = str_repeat('a', 64).'@'.str_repeat('b', 63).'.com';
    expect(strlen($recipient))->toBeLessThanOrEqual(TransactionalMailer::MAX_RECIPIENT_LENGTH);

    $client = new FakeResendClient;
    configureFakeResendTransport($client);

    expect(app(TransactionalMailer::class)->send($recipient, 'Subject', 'Body'))->toBe('resend-message-1');
    expect($client->sent[0]['to'])->toBe([$recipient]);
});

test('keeps mail infrastructure generic and console-only', function () {
    $mailClasses = collect(File::files(app_path('Mail')))
        ->map(fn ($file) => $file->getFilenameWithoutExtension())
        ->sort()
        ->values()
        ->all();

    expect($mailClasses)->toBe(['TransactionalEmail', 'TransactionalMailer']);
    expect(is_dir(app_path('Notifications')))->toBeFalse();

    $viewFiles = collect(File::files(resource_path('views/mail')))
        ->map(fn ($file) => $file->getFilename())
        ->sort()
        ->values()
        ->all();

    expect($viewFiles)->toBe(['transactional-text.blade.php', 'transactional.blade.php']);

    $mailRoutes = collect(Route::getRoutes()->getRoutes())
        ->filter(fn ($route) => str_starts_with($route->uri(), 'mail'))
        ->values();

    expect($mailRoutes)->toBeEmpty();

    $this->get('/mail/verify')->assertNotFound();
    $this->post('/mail/verify')->assertNotFound();
    $this->post('/mail:verify')->assertNotFound();
});

function configureFakeResendTransport(FakeResendClient $client): void
{
    config([
        'mail.default' => 'resend',
        'mail.mailers.resend.transport' => 'resend',
        'mail.from.address' => 'no-reply@quotveir.test',
        'mail.from.name' => 'Quotveir',
    ]);

    app('mail.manager')->extend('resend', fn () => new ResendTransport($client));
    app('mail.manager')->forgetMailers();
}

final class FakeResendClient implements ResendClient
{
    /**
     * @var array<int, array<string, mixed>>
     */
    public array $sent = [];

    public ?Throwable $failure = null;

    public object $emails;

    public function __construct()
    {
        $this->emails = new class($this)
        {
            public function __construct(private readonly FakeResendClient $client) {}

            /**
             * @param  array<string, mixed>  $parameters
             */
            public function send(array $parameters): ResendEmail
            {
                if ($this->client->failure !== null) {
                    throw $this->client->failure;
                }

                $this->client->sent[] = $parameters;

                return new ResendEmail([
                    'id' => 'resend-message-'.count($this->client->sent),
                ]);
            }
        };
    }
}
