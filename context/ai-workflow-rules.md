# AI Coding Workflow Rules

## 1. Follow a spec-driven, incremental process

- Read the relevant project documentation and existing implementation before changing code.
- Treat approved requirements, system invariants, and architecture decisions as binding.
- Implement the smallest complete unit that satisfies one clearly stated requirement.
- Preserve existing behavior unless the approved requirement explicitly changes it.
- Do not invent features, expand scope, or make speculative improvements.
- Do not begin implementation until the unit’s expected behavior and acceptance criteria are clear.
- Keep changes limited to the files and behavior required for the current unit.

## 2. Scope each unit

- Work on one unit at a time. Define its purpose, affected areas, acceptance criteria, and verification steps before editing.
- Do not combine unrelated features, cleanups, refactors, dependency upgrades, or formatting changes with the unit.
- Do not change public interfaces, data models, workflows, or architecture unless the unit requires it and the project requirements support the change.
- Preserve established naming, structure, patterns, and conventions unless they conflict with an explicit requirement.
- Report any adjacent issue you discover without fixing it as part of the current unit, unless it blocks the unit or creates an immediate correctness or security risk.

## 3. Split work into smaller steps

- Split a unit before implementation when it crosses multiple independent features or domain areas.
- Split work when it requires several distinct acceptance criteria that can be implemented and verified separately.
- Split work when a database change, API change, frontend workflow, or deployment change can be reviewed independently.
- Split risky or irreversible changes into reviewable steps. Do not combine schema migrations, data changes, and broad refactors without a clear need.
- Keep each step independently testable where practical.
- Do not split work so finely that a step has no meaningful behavior or verification outcome.

## 4. Handle missing or ambiguous requirements

- Do not guess about requirements that affect permissions, identity, money, tax, document immutability, payment verification, project state, or data retention.
- When ambiguity affects a business rule, security boundary, architecture, or persisted data, stop before implementing that behavior. State the ambiguity, explain its impact briefly, and request a decision.
- When a detail is unspecified and low-risk, follow the simplest convention already established in the codebase. Record the assumption in the unit summary.
- Do not present an assumption as an approved requirement.
- Do not weaken or bypass an existing invariant to make implementation easier.
- If documentation conflicts with code or with another document, identify the conflict and request resolution when it changes expected behavior. Do not silently choose one source.

## 5. Protect files and generated artifacts

- Do not modify generated files, vendor files, build output, or generated UI library components directly without explicit instruction.
- Extend or wrap generated UI components through supported application-level components, styles, or configuration instead.
- Do not edit dependency source inside vendor or package directories.
- Do not modify secrets, credentials, `.env` files, production data, or environment-specific deployment values.
- Do not change dependency manifests or lockfiles unless the unit requires a dependency change. Explain the need and include only the related changes.
- Do not rewrite, delete, or squash existing migrations. Add a new migration for a required schema change.
- Do not modify project-wide tooling, CI, deployment configuration, or shared design-system files unless the unit requires it and the change is authorized.
- If a protected file appears to require a change, stop and explain why before editing it.

## 6. Preserve project rules

- Enforce authorization on the server; do not rely on frontend visibility or disabled controls.
- Preserve project isolation across documents, files, messages, notifications, and real-time channels.
- Keep sent quotations, sent invoices, and published records immutable. Use linked replacement or follow-up records where the requirements call for corrections.
- Keep payment processing external. Do not treat uploaded payment proof as verified until an authorized provider verifies it.
- Preserve guest access restrictions, including email verification, expiration, revocation, view-only access, and denial of attachment access.
- Do not add goods, inventory, team accounts, online payment processing, or other explicitly excluded scope.
- Store and calculate monetary values using exact decimal representations. Do not use floating-point arithmetic for money.
- Follow the project’s established Laravel, React, MySQL, and modular-monolith patterns.

## 7. Keep documentation synchronized

- Update the relevant documentation in the same unit when implementation changes approved behavior, architecture, data models, workflows, configuration, or operational steps.
- Keep requirements, architecture, and code-standards documents consistent with the implementation. Do not change approved requirements merely to match an implementation choice.
- Document new assumptions and decisions in the appropriate project document; do not scatter them only through code comments.
- Update examples, environment-variable documentation, and setup instructions when the unit changes them.
- Do not edit unrelated documentation for style or completeness during a feature unit.

## 8. Verify before moving to the next unit

- Check the diff and confirm every change belongs to the current unit.
- Confirm the implementation meets every acceptance criterion.
- Run relevant automated tests, including authorization and failure-path tests where applicable.
- Add or update tests for new behavior and bug fixes.
- Run the applicable formatter, linter, type checker, and build checks available in the project.
- Verify migrations are additive and consistent with the project’s MySQL setup.
- Confirm no protected files, secrets, generated output, or unrelated changes were modified.
- Confirm documentation reflects any implementation changes that require documentation updates.
- Report checks that passed, checks that failed, and checks that could not be run. Do not claim a check passed unless it was run successfully.
- Do not start the next unit until the current unit’s verification is complete or any remaining blocker is clearly reported.
