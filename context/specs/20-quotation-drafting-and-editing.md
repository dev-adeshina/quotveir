# Quotation drafting and editing

> Feature-specific specification only. Follow the existing root `AGENTS.md` and project context files. Do not recreate or override project-wide architecture, coding, UI, or workflow rules. Load this specification and only the dependency specifications required for this unit.

## Purpose and scope

Implement provider draft quotation create/edit/list/preview. Support scope, exclusions, assumptions, duration, rates, expenses, manually entered tax, validity, payment terms, currency, invoice triggers, and payment-dependency conditions. Allow optional service-request link.

## Explicit exclusions and constraints

Service-only; one currency per document; no automatic tax assumptions; draft only in this unit.

## Dependencies

`18-client-provider-profile-and-role-switching`, `19-provider-invitations-and-client-service-requests`

## Acceptance criteria

Draft fields persist; validation and agreed totals work; currency is consistent; ownership is enforced.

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
