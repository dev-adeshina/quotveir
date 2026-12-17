# Production security and operational readiness

> Feature-specific specification only. Follow the existing root `AGENTS.md` and project context files. Do not recreate or override project-wide architecture, coding, UI, or workflow rules. Load this specification and only the dependency specifications required for this unit.

## Purpose and scope

Audit authentication, authorization, guest links, private files, project participation, notification isolation, HTTPS, secure cookies, CSRF, rate limits, upload validation, secret handling, and operational logs/monitoring.

## Explicit exclusions and constraints

Resolve critical findings before release; avoid sensitive data in logs.

## Dependencies

`36-production-environment-and-service-configuration`, `38-production-queues-scheduler-and-reverb`

## Acceptance criteria

Cross-account/project access is denied; guest/file controls pass; failures are observable without secret leakage.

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
