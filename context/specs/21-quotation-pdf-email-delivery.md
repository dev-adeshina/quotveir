# Quotation PDF and email delivery

> Feature-specific specification only. Follow the existing root `AGENTS.md` and project context files. Do not recreate or override project-wide architecture, coding, UI, or workflow rules. Load this specification and only the dependency specifications required for this unit.

## Purpose and scope

Render and email finalized quotation PDF. Record recipient, sent state, delivery result, and immutable sent snapshot. Disallow edits after send; allow linked replacement only before acceptance.

## Explicit exclusions and constraints

Do not mutate sent records or introduce a separate document delivery architecture.

## Dependencies

`20-quotation-drafting-and-editing`, `11-resend-email-infrastructure`, `13-pdf-rendering-infrastructure`, `14-expiring-guest-access-foundation`

## Acceptance criteria

PDF sends; sent snapshot is immutable; replacement is linked and blocked after acceptance.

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
