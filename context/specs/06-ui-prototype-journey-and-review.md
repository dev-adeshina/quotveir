# UI prototype journey and review

> Feature-specific specification only. Follow the existing root `AGENTS.md` and project context files. Do not recreate or override project-wide architecture, coding, UI, or workflow rules. Load this specification and only the dependency specifications required for this unit.

## Purpose and scope

Connect the mock journeys: request/invitation; quotation draft/send/view/accept; project creation; milestone publish/review; invoice send; payment-proof submission/verification; chat and notifications. Review all routes, responsive behavior, empty/loading/error states, and dead ends.

## Explicit exclusions and constraints

Do not connect Laravel or implement real business behavior.

## Dependencies

`01-ui-prototype-foundation`, `05-ui-project-milestone-and-communication-screens`

## Acceptance criteria

All in-scope screens form coherent, navigable mock journeys and can be demonstrated without backend services.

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
