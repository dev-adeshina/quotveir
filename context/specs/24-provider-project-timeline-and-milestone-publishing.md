# Provider project timeline and milestone publishing

> Feature-specific specification only. Follow the existing root `AGENTS.md` and project context files. Do not recreate or override project-wide architecture, coding, UI, or workflow rules. Load this specification and only the dependency specifications required for this unit.

## Purpose and scope

Allow provider to create/order milestones and publish updates with descriptions, checklists, dates, links, photos, and files. Preserve published history and store files privately with app-authorized access.

## Explicit exclusions and constraints

No client review decisions in this unit; files must not be public.

## Dependencies

`23-quotation-acceptance-and-project-creation`, `12-private-object-storage-infrastructure`

## Acceptance criteria

Provider publishes updates; history persists; private file access and participant authorization pass.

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
