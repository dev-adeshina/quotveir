# Production environment and service configuration

> Feature-specific specification only. Follow the existing root `AGENTS.md` and project context files. Do not recreate or override project-wide architecture, coding, UI, or workflow rules. Load this specification and only the dependency specifications required for this unit.

## Purpose and scope

Configure production MySQL, private S3 storage, Resend, queues, Reverb, app origins, sessions/cookies, secrets, trusted proxy settings, and controlled migrations.

## Explicit exclusions and constraints

No development credentials or test endpoints in production.

## Dependencies

`35-production-vps-provisioning`, `08-mysql-database-foundation`, `10-queue-infrastructure`, `11-resend-email-infrastructure`, `12-private-object-storage-infrastructure`, `15-reverb-echo-websocket-infrastructure`

## Acceptance criteria

All production services connect; secrets are secure; migrations and health checks work without leaking configuration.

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
