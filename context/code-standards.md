# Code Standards

These standards apply to the quotation and invoicing application: a Laravel/PHP monolith with a React frontend, MySQL database, Laravel Reverb/Echo for real-time features, Resend for email, and VPS deployment.

## 1. General principles

- Prefer clear, explicit code over clever or overly generic abstractions.
- Keep business rules in the application’s domain or service layer, not in controllers, React components, or database views.
- Organize the monolith into domain-focused modules with clear boundaries. Modules may include Accounts, Quotations, Invoices, Projects, Milestones, Payments, Messaging, Notifications, and Files.
- Keep changes narrowly scoped. Do not introduce unrelated refactors into feature work.
- Document meaningful architectural decisions and changes to business rules.
- Do not add features outside the agreed service-document scope, such as goods or inventory, online payment processing, scheduling, or team accounts.

## 2. PHP and Laravel

- Follow PSR-12 and Laravel conventions. Format PHP code consistently with Laravel Pint.
- Use descriptive names for classes, methods, variables, and database fields. Avoid abbreviations except for well-established terms.
- Use typed properties, parameter types, and return types wherever practical.
- Use Form Requests for request validation and Policies or Gates for authorization.
- Keep controllers thin: validate and authorize input, call an application action or service, and return a response.
- Use transactions for operations that must succeed or fail as one unit, such as accepting a quotation and creating its project.
- Prefer explicit domain actions—such as `AcceptQuotation` or `PublishMilestoneUpdate`—over ambiguous methods such as `process()`.
- Use events and queued jobs for work that can run asynchronously, such as sending email notifications. Keep domain state changes independent of email delivery.
- Handle exceptions centrally. Do not expose stack traces, internal IDs, or implementation details to users.

## 3. React and frontend

- Use TypeScript for frontend application code.
- Keep components focused. Separate reusable presentation components from feature-specific screens and business workflows.
- Keep API calls in a shared client or feature-level service rather than scattering request logic across components.
- Treat frontend validation as a usability aid only; enforce all security and business validation on the server.
- Represent loading, empty, success, and error states explicitly.
- Do not rely on hidden or disabled controls for access control. The server must authorize every action.
- Keep user-facing labels consistent with domain terms: quotation, invoice, project, milestone, and payment proof.

## 4. Naming and formatting

- Use names that describe the business meaning of data and actions.
- Use `snake_case` for database columns, `camelCase` for JavaScript/TypeScript variables and functions, and Laravel’s usual class naming conventions.
- Use singular model names and plural table names.
- Keep formatting automated and consistent. Run formatters and linters before submitting changes.
- Avoid unexplained “magic” values. Use named constants or configuration for meaningful limits and time periods.

## 5. Domain rules and records

- Enforce the project’s system invariants in server-side domain logic and tests. Do not duplicate them as loosely related checks across controllers.
- A sent quotation, sent invoice, or published project update is immutable. Corrections must create a linked replacement, revision, or follow-up record rather than altering the original.
- A sent quotation may be replaced only before acceptance. Preserve the relationship between the original and replacement, and retain the original record.
- Draft documents may be edited until sent. Make draft-versus-sent behavior explicit in the domain model.
- Parties must not be able to delete sent or published records. Preserve history, comments, and relevant status changes.
- Keep disputes outside the platform’s resolution workflow. Preserve records and comments without claiming to decide the dispute.
- This application supports service-based work only. Do not model goods, commodities, inventory, or product fulfillment.

## 6. Money, tax, and currencies

- Store monetary amounts using an exact decimal representation supported by the database; never use floating-point values for money.
- Store a currency code with each quotation and invoice. A document must have exactly one currency.
- Treat currency as document data, not a user-interface preference. A currency change during negotiation must be represented in the appropriate draft or replacement document.
- Tax is entered manually. Do not imply that the application calculates, validates, or reports tax compliance.
- Define and test rounding behavior explicitly for line amounts, expenses, tax, and totals.
- Do not silently convert currencies or infer exchange rates.

## 7. Identity, access, and authorization

- An email address has one account. Role switching between client and provider profiles must not create duplicate accounts.
- A provider account represents one business. Do not add staff, team-member, or internal-member accounts.
- Enforce project isolation on every read and write. A user must not access another project’s documents, messages, files, or timeline data by changing an identifier.
- Require email verification before granting guest view access.
- Guest access is view-only, expires three calendar days after invitation, and can be revoked. Enforce expiration and revocation on the server for every guest request.
- Guests cannot access attachments.
- Require a registered, signed-in account for accepting quotations and performing other authenticated actions.
- Centralize permission checks in Laravel Policies or equivalent authorization logic. Test both allowed and denied access paths.

## 8. Quotations, invoices, and payment proof

- Validate quotation fields on the server, including service description, scope, exclusions, assumptions, duration, rates, expenses, tax, validity period, and payment terms.
- Support standalone invoices and invoices generated from quotation conditions, such as acceptance, milestones, or completion. Record the triggering condition for generated invoices.
- Generate a unique transaction reference for every invoice. Ensure uniqueness at the database level as well as in application logic.
- Payments are external to the application. Do not represent a payment as verified merely because a client uploaded proof.
- Record proof uploads separately from provider verification. Only an authorized provider may mark proof as verified or rejected, and the action must be auditable.
- Do not store payment credentials or claim to process payments.

## 9. Projects and milestones

- A project begins only after the client accepts the quotation.
- Store milestone submissions and published updates as durable records. Later corrections or clarifications must not overwrite the original submission.
- Only the client may mark a milestone complete.
- Set the review deadline to three calendar days from submission. Make the deadline and its calculation consistent across the application.
- Silence does not mean approval. Do not automatically approve or complete a milestone when its review deadline passes.
- Pause later milestones when an unmet payment dependency defined in the quotation applies. Enforce this rule on the server, not only in the interface.
- Keep milestone checklists, photos, files, links, descriptions, and dates associated with the correct project and milestone.

## 10. Database and migrations

- Use MySQL-compatible schema and queries. Do not rely on behavior specific to another database.
- Use migrations for every schema change. Migrations should be reviewable and safe to run in the project’s deployment process.
- Add database constraints and indexes for important invariants, including unique transaction references and relationships between project records.
- Use foreign keys where appropriate. Choose delete behavior that preserves the no-deletion and history requirements.
- Store timestamps consistently and define application-level timezone handling. Use calendar-day calculations for the three-day access and review rules.
- Avoid storing derived totals when they can be safely calculated. If a value must be snapshotted for an immutable sent document, persist it as part of that document and test its consistency.

## 11. Files and attachments

- Store uploaded files in the configured S3-compatible storage, not in public web directories.
- Keep files private by default. Authorize every download through the application.
- Do not expose permanent public file URLs. Use appropriately short-lived access mechanisms after authorization.
- Check file size and allowed file types on the server. Do not trust file extensions or client-provided content types alone.
- Enforce guest restrictions on file access even when a guest knows or guesses a file identifier.

## 12. API and validation

- Validate all external input at the application boundary, including API requests, file uploads, and real-time events.
- Return consistent error responses without disclosing sensitive implementation details.
- Use explicit request and response shapes. Avoid returning entire database models or internal fields by default.
- Protect state-changing requests against unauthorized access and invalid state transitions.
- Make retries safe for operations that may be submitted more than once, particularly quotation acceptance, invoice generation, and payment-proof submission.

## 13. Real-time communication and notifications

- Scope chat, notifications, and WebSocket channels to the authorized user and project.
- Authorize channel subscriptions on the server. Never treat knowledge of a channel name as permission to join it.
- Use real-time events to notify clients of persisted changes; do not make the WebSocket connection the source of record.
- Persist project chat messages and notification records before broadcasting them.
- Email notifications are no-reply alerts with redirect links. Do not include private document content or attachment links in email unless the recipient has been authorized for that content.

## 14. Security and sensitive data

- Use Laravel’s authentication, password-handling, CSRF, and session protections rather than custom implementations.
- Never commit secrets, credentials, private keys, or production data to the repository.
- Store secrets in deployment environment configuration and document required variable names without documenting their values.
- Avoid logging passwords, authentication tokens, magic-link tokens, private file URLs, or unnecessary personal data.
- Use secure, expiring, single-purpose tokens for magic-link access. Revoke them when access is revoked or expires.
- Apply least privilege to application and database credentials.

## 15. Testing

- Add tests for every new business rule and bug fix.
- Use unit tests for isolated domain logic, feature tests for Laravel workflows and authorization, and frontend tests for important user interactions.
- Test authorization failures as well as successful access.
- Include tests for guest verification, expiration, revocation, and attachment denial.
- Include tests for quotation immutability and replacement rules, invoice reference uniqueness, manual payment verification, milestone review deadlines, no automatic approval, and payment-dependent pauses.
- Use factories and synthetic test data. Tests must not depend on production data or external email delivery.
- Run the relevant test suite and formatting checks before merging.

## 16. Configuration and deployment

- Keep environment-specific settings in configuration, not hard-coded in application code.
- Make queue and WebSocket behavior observable through application logs and health checks.
- Ensure deployment steps run required migrations and restart relevant workers or services.
- Do not assume a particular hosting provider beyond the project’s VPS deployment target.
- Keep deployment documentation current when application services, environment variables, queues, or WebSocket configuration change.

## 17. Pull request checklist

Before merging, confirm that:

- The change follows the relevant domain rules and does not add excluded scope.
- Authorization is enforced server-side for every affected resource and action.
- Sent or published records remain immutable.
- Validation, error handling, and relevant tests are included.
- Database changes use migrations and preserve existing records.
- No secrets or sensitive data are included in code, logs, or fixtures.
- Formatting and automated checks pass.
