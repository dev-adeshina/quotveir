# Client milestone review and completion

> Feature-specific specification only. Follow the existing root `AGENTS.md` and project context files. Do not recreate or override project-wide architecture, coding, UI, or workflow rules. Load this specification and only the dependency specifications required for this unit.

## Purpose and scope

Allow authorized client to approve, comment, request changes, or mark milestone complete. Record actor/time/history and a three-calendar-day review deadline.

## Explicit exclusions and constraints

Only clients mark complete. Silence is never approval or completion. Scheduler may send reminders but must not auto-approve.

## Dependencies

`23-quotation-acceptance-and-project-creation`, `24-provider-project-timeline-and-milestone-publishing`, `16-scheduler-and-background-task-infrastructure` (if scheduled reminders are used)

## Acceptance criteria

Role restrictions, review history, deadline boundaries, and explicit no-auto-approval behavior pass.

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
