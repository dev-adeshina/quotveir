# Production release and post-deployment verification

> Feature-specific specification only. Follow the existing root `AGENTS.md` and project context files. Do not recreate or override project-wide architecture, coding, UI, or workflow rules. Load this specification and only the dependency specifications required for this unit.

## Purpose and scope

Deploy approved revision, run controlled migrations/cache steps, verify critical routes and all production services, confirm backup and rollback readiness, and record deployed revision and outcome.

## Explicit exclusions and constraints

Do not release with unresolved critical security or workflow defects.

## Dependencies

`35-production-vps-provisioning`, `40-end-to-end-and-concurrency-verification`

## Acceptance criteria

Approved revision is live; smoke tests pass; queues/scheduler/Reverb are healthy; rollback readiness and known limitations are recorded.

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
