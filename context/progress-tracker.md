# Progress Tracker

Update this file after every meaningful implementation change.

## Current Phase

- Next unit pending

## Current Goal

- Unit 12 — Private object storage infrastructure (completed).

## Completed

- Unit 01 — UI prototype foundation (`context/specs/01-ui-prototype-foundation.md`): responsive React frame, client/provider navigation, layout primitives, reusable visual patterns, isolated mock data, and routes for every in-scope workspace.
- Dashboard CSS adjustment: mapped the typography tokens from `context/ui-context.md` into Tailwind, made the Inertia app entry SSR-safe, and fixed the desktop sidebar so the top nav bar stays at the top of the dashboard content instead of being pushed below the sidebar.
- Added a static, reusable timeline visual pattern and applied it to both client and provider project workspaces using isolated mock milestones.
- Reused the timeline pattern on the landing page as a static preview driven by the same mock milestone data.
- Unit 02 — Identity and profile screens (`context/specs/02-ui-identity-and-profile-screens.md`): mock identity forms and validation, verification/recovery previews, dashboard Start and profile selection, provider business profile, and account navigation. The landing page and public sign-in/registration screens use a shared editorial visual direction. All flows remain mock-only.
- Unit 03 — Client and provider workspaces (`context/specs/03-ui-client-and-provider-workspaces.md`): client/provider dashboard request summaries, client request listing and creation, local invitation preview, request details, and provider incoming-request list/detail. The mock client-to-provider journey is demonstrable across prototype routes; state resets on reload. No real invitations, persistence, marketplace, or approval workflow.
- Unit 04 — Quotation and invoice screens (`context/specs/04-ui-quotation-and-invoice-screens.md`): mock quotation list/editor/preview/sent/accepted/replaced/guest views and invoice list/create/detail/guest views. All specified service quotation fields, manual tax, one currency per document, sent immutability, replacement eligibility, and standalone/project invoice cases are represented. Guest views are local, read-only previews. No PDF service, email, real magic links, persistence, automatic tax engine, or payment processing.
- Unit 05 — Project milestone and communication screens (`context/specs/05-ui-project-milestone-and-communication-screens.md`): role-aware project lists/details, milestone timeline and published updates, client review actions, payment-proof states and payment-dependent pauses, project-scoped mock chat, and role-specific notification feeds. State is local and resets on reload. No real uploads, chat transport, notification persistence, WebSockets, payment verification, or automatic milestone transitions.
- Unit 06 — UI prototype journey and review (`context/specs/06-ui-prototype-journey-and-review.md`): connected request responses to quotations/invoices, quotation acceptance to project creation, invoice send and local payment-proof submission/verification to milestone state, and milestone review, chat, and role-specific notifications. Dashboards reflect the shared mock state and keep drafts private from client views. The full journey remains in memory and resets on reload; no Laravel integration, real payment processing, file uploads, or automatic milestone advancement.
- Unit 07 — Laravel/React application foundation (`context/specs/07-laravel-react-application-foundation.md`): registered a stateless `/api/health` endpoint, added its generated Wayfinder route and a typed same-origin React request client, and displayed connection state on the landing page. Updated the environment example with the Quotveir app name. No domain tables, business workflows, or secrets were added.
- Unit 08 — MySQL database foundation (`context/specs/08-mysql-database-foundation.md`): configured MySQL as the application default and in `.env.example`, verified connection to the local `quotveir` database, applied and rolled back the existing baseline migrations, and verified MySQL transaction commit/rollback behavior. Feature tests remain isolated on in-memory SQLite with lazy database refresh. No domain tables were introduced; local credentials remain in the ignored `.env`.
- Unit 09 — Authentication and authorization foundation (`context/specs/09-authentication-and-authorization-foundation.md`): added rate-limited session login/logout with session rotation and invalidation, secure production session cookies, CSRF-protected Inertia requests, hashed-password verification, safe shared identity props, and a self-only user policy. Registration, profile/team workflows, and domain permissions remain excluded.
- Unit 10 — Queue infrastructure (`context/specs/10-queue-infrastructure.md`): configured the database queue connection, environment-driven worker defaults and CLI overrides, timeout/backoff/retry handling, and database failed-job recording; added the harmless verification job and verified dispatch, processing, persistence, failure, retry, and boundary behavior. No business-specific email, notification, or automation jobs were added.
- Unit 11 — Resend email infrastructure (`context/specs/11-resend-email-infrastructure.md`): configured the Resend mailer, API key and no-reply sender environment variables without committed secrets, added the generic transactional mailable and safe mailer wrapper, and added the console-only `mail:verify` transport check with cache-backed sent/failed results. Verified provider-error sanitization, invalid input and boundary handling, retries/duplicates, and exclusion of domain templates and triggers.
- Unit 12 — Private object storage infrastructure (`context/specs/12-private-object-storage-infrastructure.md`): configured the S3-compatible `s3` disk with private visibility, environment-driven endpoint and credentials without committed secrets, an enabled exception policy, and no permanent URL configuration. Added `PrivateObjectStorage` for owner-scoped uploads, persisted metadata, idempotent deletes, content-based file validation, safe UUID storage keys, and short-lived temporary URLs, with `PrivateObjectPolicy` authorization. Verified private visibility, cross-account denial, upload/metadata/delete retries, validation and size/key/TTL boundaries, sanitized provider failures, and exclusion of attachments, payment proofs, public file URLs, and HTTP routes.

## In Progress

- None.

## Next Up

- To be determined.

## Open Questions

- None.

## Architecture Decisions

- Unit 01 uses isolated frontend mock data only; no backend/auth/persistence/email/PDF/upload/queue/WebSocket behavior is added.
- Prototype routes are established now for all in-scope workspaces; future units will replace placeholder screens with specified mock flows.
- Unit 07 uses a stateless, same-origin API request boundary with a generated Wayfinder route. The health response exposes only a generic status; the prototype remains mock-only and no domain persistence was introduced.
- Unit 08 uses MySQL with `utf8mb4`, `utf8mb4_unicode_ci`, and strict mode for local application data; PHPUnit remains isolated on in-memory SQLite. The local MySQL database has Laravel's existing baseline migrations applied to support database-backed sessions; no feature-domain schema was added.
- Unit 09 uses Laravel's web session guard and Eloquent user provider. Login rotates the session identifier, logout invalidates the session, and Inertia shares only the user's id, name, and email. User-policy discovery supports self-account authorization without adding domain permissions.
- Unit 10 uses Laravel's database queue and `failed_jobs` table with environment-driven worker defaults (`tries`, `backoff`, `timeout`, sleep, memory, and batch limits) exposed through the application's `queue:work` command. `VerifyQueueJob` is an operational probe only and records its result in the configured cache store; retry operations remain Artisan commands and no queue operations are exposed over HTTP.
- Unit 11 uses Laravel's `resend` mailer with `resend/resend-php` and `RESEND_API_KEY` from `config/services.php`. `TransactionalMailer` sends the generic `TransactionalEmail` mailable synchronously, validates recipients and content, and converts provider failures to a generic exception without credentials, recipients, or raw provider details. `mail:verify` is console-only, stores only a hashed recipient and generic status in cache, and introduces no domain templates or notification triggers.
- Unit 12 uses Laravel's `s3` disk backed by `league/flysystem-aws-s3-v3` as S3-compatible private object storage with private visibility, no permanent URL, and endpoint/path-style configuration from environment variables. `PrivateObjectStorage` enforces content-detected file validation, 10 MB size limits, safe UUID keys under owner namespaces, generic provider-failure exceptions, idempotent deletes, and bounded short-lived temporary URLs; `PrivateObjectPolicy` authorizes object access by owning user without adding attachment, payment-proof, or HTTP file-serving features.

## Session Notes

- Repo was a fresh Laravel + Inertia React starter with only a welcome page. Existing feature tests pass (`php artisan test --compact`).
- Unit 01 verification: `npm run build`, `npm run types:check`, scoped `npx vp fmt --check resources/js resources/css vite.config.ts`, 19 Vitest prototype tests, 20 Pest tests, and Pint all pass.
- Dev-mode check: dashboard HTML now server-renders with the expected styles and no Inertia SSR error; production CSS contains the specified typography tokens.
- Markdown verification: `npm run check` passes formatting and lint checks across the project.
- Markdown cleanup: corrected the root guidance reference, milestone review terminology, and architecture/frontend tooling entries; replaced the placeholder README with project setup and verification notes.
- Landing page refreshed with a responsive editorial hero inspired by the supplied reference; sign-in and registration remain prominent, and prototype navigation and timeline preview are retained below it.
- Sign-in and registration use the same editorial visual style, while verification and recovery retain the standard auth layout.
- Unit 03 verification: TypeScript check, 42 frontend tests, 24 Laravel tests (188 assertions), production build, and the browser client-to-provider request journey pass.
- Unit 04 verification: TypeScript check, formatting/lint check, 57 frontend tests, production build, and browser journeys for quotation draft/send/replacement, invoice creation, guest previews, and reload-reset mock state pass. No PHP routes or backend behavior changed.
- Unit 05 verification: TypeScript check, formatting/lint check, all 67 frontend tests, production build, and browser journeys for provider milestone updates, client completion, project chat, and notifications pass. No PHP routes or backend behavior changed.
- Unit 06 verification: `npm run types:check`, all 72 frontend tests, `npm run check`, and `npm run build` pass. Browser journey covered request → quotation send/accept → project/invoice creation → invoice send → payment-proof submission/verification → milestone review/completion → chat and notifications. Mobile navigation rendered without horizontal overflow, and reloading reset the mock journey. The production build reports only the existing optional `fontaine` notice.
- Unit 07 verification: 26 Laravel tests (191 assertions), 75 frontend tests, TypeScript, formatting/lint, and production build pass. `composer run dev` started Laravel and Vite on 8001 and 5174 because the default ports were occupied; `/api/health` and the Vite entry module returned 200, and the browser displayed “Backend connected.” `.env` remains ignored and unchanged; the build retains the existing optional `fontaine` notice.
- Unit 08 verification: Laravel connected to MySQL 8.4 on the local `quotveir` schema. The three existing baseline migrations applied and rolled back; the schema was left with only the migration repository and none of the excluded domain tables. An InnoDB temporary-table probe verified committed writes persist and failed transactions roll back. All 29 Laravel tests (201 assertions), PHPStan with a 512 MB limit, Pint, frontend formatting/lint, and TypeScript checks pass. No secrets or domain migrations were committed.
- Unit 08 runtime follow-up: reapplied the existing baseline migrations after rollback so Laravel's configured database session driver has its required `sessions` table. The home page and `/api/health` both returned HTTP 200. The database contains only Laravel starter tables; no feature-domain schema or credentials were committed.
- Unit 09 verification: all 42 Laravel tests (271 assertions), PHPStan, Pint, frontend formatting/lint, TypeScript, and production build pass. Live web middleware checks confirmed a missing CSRF token returns 419, a valid token reaches login validation, and session cookies are HttpOnly and SameSite=Lax.
- Unit 10 verification: 60 Laravel tests (419 assertions) cover environment-driven queue/worker configuration, CLI overrides, verification job dispatch and persisted cache result, invalid markers/backoff, duplicate processing, retry timing boundaries, failed-job recording and `queue:retry`, console-only retry operations, and exclusion of business jobs. PHPStan, Pint, frontend formatting/lint, TypeScript, and production build pass.
- Unit 11 verification: 81 Laravel tests (506 assertions) cover Resend mailer/sender configuration and blank example credentials, generic mailable rendering and sanitization, verified email delivery and persisted cache result, safe provider failures without secret/recipient leakage, retry and duplicate verification runs, invalid content/recipient input, content and recipient length boundaries, and generic console-only scope. PHPStan, Pint, frontend formatting/lint, TypeScript, and production build pass.
- Unit 12 verification: 111 Laravel tests (689 assertions) cover S3-compatible private disk configuration and blank example credentials, signed temporary URL generation, upload/metadata/delete persistence with private visibility, content-detected MIME validation and safe keys, size/key/TTL boundaries, cross-account authorization denial, idempotent deletes and repeated uploads, sanitized provider failures, and exclusion of attachments, payment proofs, public URLs, and routes. PHPStan, Pint, frontend formatting/lint, TypeScript, and production build pass.
