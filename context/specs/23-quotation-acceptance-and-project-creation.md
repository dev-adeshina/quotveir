# Quotation acceptance and project creation

> Feature-specific specification only. Follow the existing root `AGENTS.md` and project context files. Do not recreate or override project-wide architecture, coding, UI, or workflow rules. Load this specification and only the dependency specifications required for this unit.

## Purpose and scope

Allow the associated registered, signed-in client to accept a quotation. Record actor/time and transactionally create the project plus initial timeline exactly once. Preserve accepted quotation immutably.

## Explicit exclusions and constraints

Guest viewers cannot accept; no duplicate projects on retries.

## Dependencies

`18-client-provider-profile-and-role-switching`, `20-quotation-drafting-and-editing`, `21-quotation-pdf-email-delivery`, `22-quotation-guest-viewing-and-verification`

## Acceptance criteria

Authorized acceptance creates one project/timeline; rollback and idempotency work; accepted quote is immutable.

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
