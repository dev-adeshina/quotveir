# Persistent in-app notification feed

> Feature-specific specification only. Follow the existing root `AGENTS.md` and project context files. Do not recreate or override project-wide architecture, coding, UI, or workflow rules. Load this specification and only the dependency specifications required for this unit.

## Purpose and scope

Persist notifications for relevant quotation, invoice, payment, milestone, gating, and chat events. Provide feed, unread count, read state, and safe redirect. Restrict each record to its recipient.

## Explicit exclusions and constraints

Notifications are durable records, not WebSocket-only events.

## Dependencies

`21-quotation-pdf-email-delivery`, `23-quotation-acceptance-and-project-creation`, `25-client-milestone-review-and-completion`, `27-invoice-pdf-delivery-and-guest-viewing`, `28-payment-proof-submission-and-verification`, `30-payment-dependent-milestone-gating`, `31-project-chat-and-message-persistence`

## Acceptance criteria

Correct events create persistent recipient notifications; read state/unread count and authorization work; duplicates are controlled.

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
