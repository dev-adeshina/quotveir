# Quotveir

Quotveir is a Laravel and React monolith for independent service providers and their clients.

The project covers service quotations, invoices, external payment proof, project milestones,
project chat, notifications, and VPS deployment. Detailed product and implementation context is
available in [context/](context/).

## Technology

- Laravel and PHP
- React and TypeScript
- Inertia
- MySQL
- Laravel Reverb
- Vite

## Local development

Create a local MySQL database, copy `.env.example` to `.env`, and set the
database username and password for your MySQL installation. Then install the
dependencies, generate an application key, and run the migrations:

```bash
mysql -u root -p -e "CREATE DATABASE quotveir CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
cp .env.example .env
composer install
npm install
php artisan key:generate
php artisan migrate
```

Start the application and Vite development server:

```bash
php artisan serve
npm run dev
```

Check migration state with `php artisan migrate:status`. To verify rollback,
use `php artisan migrate:rollback --step=1` only against a disposable local
database; it reverses the most recently applied migration.

Feature tests use an isolated in-memory SQLite database configured in
`phpunit.xml`; they do not use the local MySQL database.

## Queue workers

Queues use Laravel's database queue connection and the baseline `jobs`,
`job_batches`, and `failed_jobs` tables. Worker defaults are environment-driven
through `config/queue.php` and the `QUEUE_WORKER_*` variables in `.env.example`;
explicit `php artisan queue:work` options override those defaults.

Run a worker during development with `php artisan queue:work`. On the VPS,
supervise `php artisan queue:work`, restart workers during deployment with
`php artisan queue:restart`, inspect failed jobs with `php artisan queue:failed`,
and requeue them with `php artisan queue:retry <uuid>`.

## Scheduled tasks

Laravel's scheduler runs one harmless verification job,
`App\Jobs\VerifyScheduledTaskJob`, daily at `00:00` in the configured
scheduler timezone. `APP_TIMEZONE` and `SCHEDULE_TIMEZONE` default to `UTC`;
when `SCHEDULE_TIMEZONE` is blank, the scheduler follows `APP_TIMEZONE`.
The scheduled task dispatches the job through the configured queue connection,
and the job records its result in the configured cache store when a worker
processes it.

Run the scheduler locally with `php artisan schedule:work` instead of adding a
local cron entry, trigger a single due run with `php artisan schedule:run`, or
inspect tasks with `php artisan schedule:list`. Business reminders, expiry
cleanup, auto-approvals, and invoice automation are not scheduled.

## Email delivery

Transactional email uses Resend through Laravel's `resend` mailer and the
`resend/resend-php` client. Set `MAIL_MAILER=resend`, `RESEND_API_KEY`,
`MAIL_FROM_ADDRESS`, and `MAIL_FROM_NAME` in the environment; keep the API key
out of version control. `.env.example` documents the variable names without
values.

Reusable messages are sent through `App\Mail\TransactionalMailer` using the
generic `App\Mail\TransactionalEmail` mailable. Verify the configured transport
from the console:

```bash
php artisan mail:verify recipient@example.com
```

Provider failures are reported without exposing credentials, recipients, or raw
provider responses.

## Private file storage

Uploaded files and generated documents use Laravel's `s3` filesystem disk as
private object storage through any S3-compatible provider. Set
`FILESYSTEM_DISK=s3`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`,
`AWS_DEFAULT_REGION`, `AWS_BUCKET`, `AWS_ENDPOINT`, and
`AWS_USE_PATH_STYLE_ENDPOINT`; keep credentials out of version control.
`.env.example` documents the variable names without values.

The disk uses private visibility, permanent URLs are not configured, and
storage failures raise exceptions instead of returning false. Use
`App\Storage\PrivateObjectStorage` for owner-scoped uploads, metadata,
deletes, and short-lived temporary access URLs. File validation uses detected
content types and generates UUID-based storage keys, while
`PrivateObjectPolicy` restricts access to the owning account. Supported file
types are PDF, JPEG, PNG, and WebP up to 10 MB.

## PDF rendering

Server-side PDFs use `barryvdh/laravel-dompdf` with Dompdf's bundled DejaVu Sans
font and private font storage under `storage/app/private/dompdf/fonts`.
JavaScript, embedded PHP, and remote file access are disabled, and generated
documents are not written to public storage.

Use `App\Pdf\PdfRenderer::render()` to render trusted server-side HTML into PDF
bytes, optionally specifying a supported paper size and portrait or landscape
orientation. The renderer is stateless and reusable across requests; business
templates and delivery belong to later units.

## Guest access

Guest access grants are issued and checked through
`App\Domain\Access\GuestAccessService`. Each grant targets one invited email
address and a generic scope type and identifier. Tokens are generated from 32
random bytes, returned once for delivery, and stored only as SHA-256 hashes in
`guest_access_grants`.

Recipient email verification is required before read access. Verification and
read authorization must match the invited email address and scope; grants
expire three calendar days after they are sent and can be revoked early.
Verification and revocation are idempotent, read access is enforced by
`GuestAccessGrantPolicy`, and guest access never authorizes writes or
attachments. Quotation and invoice templates, delivery, HTTP routes, and
attachments belong to later units.

## Realtime broadcasting

Real-time updates use Laravel Reverb through the `reverb` broadcasting driver
and Laravel Echo with `pusher-js` in the browser. Set
`BROADCAST_CONNECTION=reverb`, `REVERB_APP_ID`, `REVERB_APP_KEY`,
`REVERB_APP_SECRET`, `REVERB_HOST`, `REVERB_PORT`, `REVERB_SCHEME`, and the
matching `VITE_REVERB_*` variables; keep credentials out of version control.
`.env.example` documents the required variable names without credential values.

Start the WebSocket server with `php artisan reverb:start` alongside the
application and Vite. `resources/js/lib/echo-client.ts` initializes Echo lazily
in the browser only and reads the `VITE_REVERB_*` connection settings.

Broadcast `App\Events\TestBroadcast` to the authenticated user's private
`test.{userId}` channel and authorize subscriptions in `routes/channels.php`.
The `/broadcasting/auth` endpoint rejects unauthenticated, cross-account, and
malformed private channel authorization requests. The Echo helper validates
received test payloads and exposes connection status, error, and reconnect
callbacks; project chat and business notification feeds belong to later units.

Run the available checks before submitting changes:

```bash
npm run check
npm run types:check
php artisan test --compact
```
