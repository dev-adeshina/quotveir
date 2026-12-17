# Quotation and invoice screens

> Feature-specific specification only. Follow the existing root `AGENTS.md` and project context files. Do not recreate or override project-wide architecture, coding, UI, or workflow rules. Load this specification and only the dependency specifications required for this unit.

## Purpose and scope

Prototype quotation list/editor/preview/sent/accepted/replaced/guest views and invoice list/create/detail/guest views. Include all quote fields: scope, exclusions, assumptions, duration, rates, expenses, manual tax, validity, payment terms, currency, invoice triggers, and payment dependencies. Represent service-only documents and one currency per document.

## Explicit exclusions and constraints

No PDF service, email, actual magic links, persistence, automatic tax engine, or payment processing.

## Dependencies

`01-ui-prototype-foundation`, `02-ui-identity-and-profile-screens`, `03-ui-client-and-provider-workspaces`

## Acceptance criteria

Document screens are navigable; sent immutability and replacement eligibility are clear; standalone and project invoices are represented.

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
