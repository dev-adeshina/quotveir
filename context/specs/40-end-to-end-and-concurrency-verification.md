# End-to-end and concurrency verification

> Feature-specific specification only. Follow the existing root `AGENTS.md` and project context files. Do not recreate or override project-wide architecture, coding, UI, or workflow rules. Load this specification and only the dependency specifications required for this unit.

## Purpose and scope

Run end-to-end workflows across all product areas and verify email, PDF, storage, queue, scheduler, Reverb, and notifications together. Test 100 simultaneous signed-in users and 100 open WebSocket connections; record latency, errors, resource use, and limitations.

## Explicit exclusions and constraints

Do not conceal unmet targets. Verify immutability, no payment processing, no silence-as-approval, and persistence independent of WebSockets.

## Dependencies

`17-account-registration-and-verification`, `39-production-security-and-operational-readiness`

## Acceptance criteria

Critical journeys pass; authorization remains correct; both stated concurrency targets are tested and results recorded.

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
