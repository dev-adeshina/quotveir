# Architecture

## Stack

| Layer                  | Technology                                                       | Role                                                                                                                                                                      | Decision status |
| ---------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| Application            | Laravel / PHP                                                    | Monolithic backend: domain rules, web requests, authentication, document generation, notifications, and database access.                                                  | Agreed          |
| User interface         | React                                                            | Provider and client application, built and deployed with the Laravel application.                                                                                         | Agreed          |
| Frontend build tooling | Vite with the Laravel Vite plugin                                | Builds React assets for the Laravel monolith.                                                                                                                             | Agreed          |
| ORM                    | Laravel Eloquent                                                 | PHP-native database access and model relationships. Keep one ORM in the Laravel application; do not add Prisma to this PHP monolith.                                      | Recommended     |
| Relational database    | MySQL                                                            | Persistent records for accounts, profiles, documents, projects, messages, payments, invitations, and audit events.                                                        | Agreed          |
| Real-time transport    | Laravel Reverb, Laravel Echo                                     | Broadcasts authorized project updates, chat events, and notifications to connected browsers.                                                                              | Agreed          |
| Email delivery         | Resend                                                           | Sends invitations, quotation and invoice emails, PDFs, and no-reply notifications.                                                                                        | Agreed          |
| PDF generation         | barryvdh/laravel-dompdf (Dompdf)                                 | Reusable server-side HTML-to-PDF rendering with embedded typography, page sizing, and multi-page support. Business quotation and invoice templates belong to later units. | Agreed          |
| Private file storage   | Private object storage, preferably S3-compatible                 | Stores uploaded documents, photos, payment proofs, and generated PDF snapshots. Select the provider before implementation.                                                | Proposed        |
| Queue and cache        | Laravel database queue and database cache for initial deployment | Runs background jobs and holds temporary cache data without adding a separate Redis service initially. Revisit after load testing.                                        | Proposed        |
| Hosting                | VPS                                                              | Runs the Laravel application, database, queue worker, scheduler, and Reverb for the initial deployment.                                                                   | Agreed          |
| AI                     | None                                                             | No AI model or AI-powered features are part of the current scope.                                                                                                         | Agreed          |

Laravel Sanctum is a suitable option if the React interface communicates with Laravel as a first-party SPA: its cookie-based approach uses Laravel sessions and CSRF protection, and expects the SPA and backend to share a top-level domain. Reverb broadcasts through Laravel’s broadcasting system; private channels require authorization, which is important for project data.

## System Boundaries

This is a modular monolith. Business rules live in Laravel domain modules; React handles presentation; database records remain the source of truth. Do not split these modules into separately deployed services for the initial release.

### Suggested application structure

```text
app/
  Domain/
    Accounts/        Users, role profiles, email verification
    Access/          Invitations, guest access, authorization rules
    ServiceRequests/ Client-to-provider service requests
    Quotes/          Quotations, versions, negotiation, acceptance
    Invoices/        Invoice generation and invoice lifecycle
    Payments/        Payment references, proof submissions, verification
    Projects/        Projects, milestones, checklists, timeline
    Chat/            Project-scoped conversations and messages
    Notifications/   In-app notification records and preferences
  Http/
    Controllers/     Translate HTTP requests into application actions
    Requests/        Validate and authorize incoming request data
    Resources/       Shape data returned to React
  Jobs/              Queued email, PDF, and deadline-processing work
  Events/            Domain events used for notifications and broadcasts
  Mail/              No-reply email messages and templates
  Policies/          Record-level access checks
  Models/            Eloquent persistence models, if not owned by modules
routes/
  web.php            Browser routes
  api.php            React-to-Laravel application endpoints
  channels.php       Reverb channel authorization
resources/
  js/                React interface
  views/
    pdf/             HTML templates used to render quotation and invoice PDFs
database/
  migrations/        Schema changes
  factories/         Test data builders
  seeders/           Development and test setup
tests/
  Feature/           End-to-end behavior and access-control tests
  Unit/              Domain-rule tests
```

### Ownership rules

- `app/Domain/*` owns business behavior and state transitions. Controllers must not implement quotation, invoice, payment, or milestone rules.
- `app/Http/*` handles the application boundary: request validation, authorization, and response formatting.
- `app/Policies` and domain authorization rules enforce ownership on every read and write. Hiding a button in React is not authorization.
- `app/Jobs` performs work that should not block a web request, such as sending emails or generating PDFs.
- React can request and display application state, but it cannot decide whether a quote is accepted, a payment verified, or a milestone complete.
- `routes/channels.php` and channel authorization rules restrict Reverb subscriptions to users with access to the corresponding project. Private channels require authenticated and authorized access.

## Storage Model

| Data                        | Store                                              | Examples and rules                                                                                                                                                                                |
| --------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Durable application records | MySQL                                              | Users, profiles, service requests, quotes and versions, invoices, payment references and submissions, projects, milestones, comments, chat, notifications, invitation metadata, and audit events. |
| File contents               | Private object storage — provider not selected     | Uploaded documents, project photos, payment proof, and generated PDF snapshots. Store file metadata and object keys in MySQL, not file bytes.                                                     |
| Cache                       | Laravel cache — proposed database driver initially | Temporary or recomputable data only. Cache is never the source of truth for ownership, document status, payment verification, or milestone approval.                                              |
| Queue                       | Laravel queue — proposed database driver initially | Pending email/PDF jobs, notifications, and scheduled deadline processing. Queue jobs are operational work, not the canonical record of an action.                                                 |
| Browser session             | Secure Laravel session cookie                      | Authenticated session state. Do not store passwords, session credentials, or bearer access tokens in React local storage.                                                                         |

### Database records

Use MySQL for structured, relational records, including:

- A user with one unique email address and email-verification state.
- Separate provider and client profiles connected to the user account.
- A provider profile representing one service provider/business, with no staff accounts.
- Service requests connecting a client and provider.
- Quotes, linked quote versions, quote fields, conditions, currency, manually entered tax, and expiry.
- Invoices and their unique platform-generated payment references.
- Payment submissions, external transaction details, uploaded-proof metadata, and provider verification state.
- Projects, milestones, checklist items, comments, project chat, and notification records.
- Invitation/access records containing the intended email, scope, sent time, expiry, and revocation state.
- Audit events recording important actor, action, and timestamp information.

Store monetary values as fixed-precision decimal values with an explicit currency code. Do not use floating-point values for money. Each document has one currency; the app does not perform currency conversion or calculate tax.

### File storage

Store uploaded files and generated PDFs in private file storage. Keep a database record for each file containing at least its owning project or document, uploader, storage key, filename, media type, size, and creation time.

- Support photos and documents; do not accept video uploads. Video may be represented by a link.
- Attach quotation and invoice PDFs to their delivery emails.
- Preserve a PDF snapshot for each sent document version so the delivered document remains reproducible.
- Do not expose permanent public URLs. Check authorization before serving a file or issue a short-lived, scoped download URL.
- View-only guest access does not expose project attachments.
- Party users cannot delete records. Any concealment of sensitive credentials must not remove the underlying audit history.

### Cache

Cache only data that can be safely recomputed, such as temporary throttling counters or short-lived UI data. Invitation validity, revocation, payment verification, document state, and access ownership must be checked against durable records.

## Authentication and Access Model

### Accounts and roles

- A normalized email address is unique to one account.
- Email verification is required for invited recipients to view documents or projects.
- One account may have both a provider profile and a client profile; the user switches active role in the interface.
- A provider account represents one provider/business. There are no team or coworker accounts.
- A client can access projects connected to their client profile. A provider can access projects connected to their provider profile.
- The backend checks profile ownership on every request. The selected UI role does not grant access to another user’s records.

### Invitations and guest access

- A provider invites a client by sending a quotation or invoice.
- A client can invite a provider; this creates a service request for a quote or invoice.
- A view-only guest invitation is scoped to the specific document or project and intended email address.
- Guest access requires email verification, is view-only, exposes no project attachments, expires three calendar days after the access invitation is sent, and can be revoked earlier.
- Registration or sign-in with the invited email is required before accepting a quote or taking other authenticated actions.
- Do not treat possession of a URL alone as authorization.

### Realtime access

Use authenticated, private Reverb channels scoped to a project. Channel authorization must use the same project-ownership rules as HTTP requests. Never broadcast private project data on a public channel. Laravel’s broadcasting model supports public and private channels; private channels require authentication and authorization.

## AI and Background Tasks

### AI

No AI services, models, or AI-generated content are planned.

### Background tasks

Use Laravel queued jobs for work that should not hold open a user request:

- Send no-reply emails and document PDFs through Resend.
- Generate and store PDF snapshots for sent quotations and invoices.
- Send in-app and email notifications after relevant actions.
- Process milestone review deadlines and invitation expiration.
- Broadcast events after the underlying database transaction has committed.

Queue workers are long-lived processes. The VPS deployment must keep them running and restart them during deployment; a process manager is required for that. Reverb is also a long-running WebSocket server and should run as a managed VPS process.

Important actions must be committed to MySQL before email or WebSocket work is dispatched. A failed email or broadcast must not undo a quote acceptance, payment verification, or milestone action.

## Invariants

The codebase must never violate these rules:

1. **Project isolation:** A user can only read or change projects connected to their own client or provider profile. Apply the rule in backend queries, policies, and Reverb channel authorization.
2. **Verified invited email:** A recipient must verify the email address the invitation was sent to before view-only access. Acceptance and other actions require registration or sign-in with that email.
3. **Guest limits:** Guest access is scoped, read-only, attachment-free, expires three calendar days after the access invitation is sent, and can be revoked before expiry.
4. **Sent document history:** Sent documents are not edited in place. A quotation can be superseded with a linked version only before acceptance. The accepted quotation version and its currency are locked.
5. **Client controls milestone approval:** Party A cannot approve a milestone on Party B’s behalf. A missed three-calendar-day review deadline never counts as approval.
6. **Payment is external:** The application never claims that an external payment occurred just because proof was uploaded. A payment is verified only after Party A reviews and verifies the submitted proof.
7. **Unique invoice reference:** Each invoice has one unique platform-generated payment reference. Multiple payment submissions against that invoice are separate records.
8. **Quotation controls billing dependencies:** Invoice generation and milestone payment dependencies follow the accepted quotation plan. A milestone requiring an unmet payment condition must not proceed.
9. **One currency per document:** Every quote or invoice has one explicit currency. Currency may change during quote negotiation, but an accepted quote’s currency cannot change. The system does not perform FX conversion or calculate tax.
10. **No party deletion:** Party users cannot delete sent documents, project history, payment submissions, or chat records.
11. **Notifications are not actions:** Email and in-app notifications are informational links. Acceptances, approvals, comments, payment verification, and other changes happen through authorized application actions.
12. **Database is authoritative:** Cache, queue state, email delivery, and WebSocket messages never override durable MySQL application state.
13. **Idempotent side effects:** Retrying a queued job must not create duplicate invoices, duplicate quote versions, or duplicate payment-verification actions.
14. **No attachment bypass:** A guest-view route or WebSocket event must never expose a project attachment to a view-only guest.
