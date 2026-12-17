# UI prototype foundation

> Feature-specific specification only. Follow the existing root `AGENTS.md` and project context files. Do not recreate or override project-wide architecture, coding, UI, or workflow rules. Load this specification and only the dependency specifications required for this unit.

## Purpose and scope

Build the shared responsive React prototype frame, navigation, layout primitives, and reusable visual patterns using the existing `context/ui-context.md`. Use isolated dummy data. Establish routes for all in-scope workspaces.

## Explicit exclusions and constraints

No real backend, authentication, persistence, email, PDFs, uploads, queues, or WebSockets.

## Dependencies

None.

## Acceptance criteria

The frontend runs locally; shared navigation and layouts work at desktop/tablet/mobile sizes; mock data is isolated; no speculative product modules are added.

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
