# Invoice PDF delivery and guest viewing

> Feature-specific specification only. Follow the existing root `AGENTS.md` and project context files. Do not recreate or override project-wide architecture, coding, UI, or workflow rules. Load this specification and only the dependency specifications required for this unit.

## Purpose and scope

Send immutable invoice PDF via Resend and reuse the quotation guest-access mechanism for recipient verification and read-only viewing. Do not build a second magic-link system.

## Explicit exclusions and constraints

Guest access does not expose project attachments or payment proofs.

## Dependencies

`26-invoice-drafting-and-management`, `11-resend-email-infrastructure`, `13-pdf-rendering-infrastructure`, `14-expiring-guest-access-foundation`, `22-quotation-guest-viewing-and-verification`

## Acceptance criteria

Invoice PDF sends; guest verification/expiry/revocation work; sent invoice is immutable.

## Unit-specific tests

Write and run tests for this unit's behavior, persistence, validation, authorization, failure paths, and relevant integration boundaries. Include:

- Happy-path behavior and persisted result.
- Invalid input and expected failure behavior.
- Unauthorized and cross-account access attempts.
- Duplicate/retry behavior where operations may be repeated.
- Boundary conditions, including date/time boundaries where applicable.
- Regression tests for every explicit exclusion or business rule above.

## Implementation boundary

Implement this unit as a complete, independently verifiable slice. Include its interface where applicable, server-side rules, persistence where applicable, authorization, and unit-specific tests together. Verify infrastructure prerequisites before dependent features use them. Do not implement future units early.

## Documentation and progress

Update `context/progress-tracker.md` after meaningful implementation progress, following the existing `AGENTS.md`. Update another existing context document only if implementation genuinely changes architecture, product scope, or documented standards. Do not create duplicate project-wide context documents.
