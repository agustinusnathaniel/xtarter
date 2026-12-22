# Architecture Decision Records

This directory holds the architecture decision records for xtarterize. Each file records one decision and the reasoning behind it. Records live at the top level or in a subdirectory for the area they affect.

## When to write a record

Write a record when a future agent, reading only the code, would reasonably undo the decision. The code shows what exists; a record earns its place by holding what the code cannot show:

- **A rejected approach**: an option that was tried or weighed and turned down, whose absence from the code would otherwise look like an oversight.
- **An outside constraint**: a tool limitation, platform rule, or downstream consumer that shapes the code from beyond the repository.
- **A reversal**: a change that replaces an earlier recorded decision.

Measure a change by that test alone. Its size, a new dependency, or a new module are explained by the code and git history, so they call for a record only when one of the cases above also applies. Routine maintenance policies, completed migrations and cleanups, feature-level or presentation details, and internal style conventions belong in code, in a guide, or in git history.

When a rule can be checked mechanically, enforce it with a lint rule or test. The record then keeps only the reasoning the check cannot express, or is deleted if none remains.

## Conventions

- One decision per file. If a change involves independent decisions, write one record for each.
- Use the next unused number. Do not renumber existing records; gaps left by retired records are normal.
- Record the decision and its reasons, not the implementation, for a reader who needs the decision and why. Symbol names, version pins, and changing counts go stale.
- Change a decision by superseding it, not by rewriting it. A new record that reverses or replaces an old one states what it replaced. Once the replacing record carries the old record's reasoning, delete the old record rather than keeping a stub.

`pnpm verify:repo` checks the mechanical rules: `NNN-short-title.md` names, a Status near the top, about 500 words at most, no code fences or repository paths, that every record is listed in the index below, and that ADR numbers cited in source code have a record.

## Fields

New records have a Status, a Date, and the sections Context, Decision, Rationale, Consequences, and Alternatives when other options were considered. Status is one of `Proposed`, `Accepted`, or `Rejected`; a record whose decision has been replaced is retired per the Conventions, so `Superseded` statuses do not linger. Earlier records may predate this convention: some omit the Date or Context, and some use forms like `Superseded by ADR-NNN` or `Accepted (Supersedes ...)`.

## Records

Records at the top level apply across areas. The rest are grouped by the area in their directory. Numbers can repeat across areas.

- ADR-002: [Package Boundaries and Dependency Graph](002-package-boundaries.md)
- ADR-028: [Agent-Negotiated Markdown via Repo-Owned Worker](028-agent-negotiated-markdown-via-worker.md)
- ADR-042: [Publish the Conformance Rules as a Shared Config Package](042-shared-conformance-config-package.md)
- ADR-048: [CLI Journeys Run on Vitest](048-cli-journeys-run-on-vitest.md)

### xtarterize

- ADR-010: [Config Patching Preserves the User's File](xtarterize/010-surgical-json-patching.md)
- ADR-014: [Vite Plus Toolchain](xtarterize/014-vite-plus-migration.md)
- ADR-020: [Include Ultracite as a First-Class Conformance Dependency](xtarterize/020-ultracite-integration.md)
- ADR-022: [Run Manifest for Undo Support](xtarterize/022-run-manifest-for-undo.md)
- ADR-024: [Offline Task Query Engine](xtarterize/024-natural-language-task-query.md)
- ADR-028: [Plan, Then Execute Against Current Files](xtarterize/028-apply-plan-and-execute.md)
- ADR-030: [Command Session Owns the Command Lifecycle](xtarterize/030-command-session.md)
- ADR-033: [Ecosystem Evaluation for Detection and Config](xtarterize/033-ecosystem-evaluation.md)
- ADR-034: [Detection Reads Its Inputs Directly](xtarterize/034-direct-project-detection.md)
- ADR-036: [Effect Orchestration Layer for CLI Command Programs](xtarterize/036-effect-orchestration-layer.md)
- ADR-037: [Remove External Task Plugins and the Promise Task Contract](xtarterize/037-remove-external-task-plugins.md)
- ADR-040: [Interactive Task Choices](xtarterize/040-interactive-task-choices.md)
- ADR-043: [Managed Lint Configs by Default](xtarterize/043-managed-lint-configs-by-default.md)
- ADR-044: [ESLint and Prettier Are Unsupported](xtarterize/044-eslint-and-prettier-unsupported.md)
- ADR-045: [Vite+ Lint and Format Settings Live in the Vite Config](xtarterize/045-vite-plus-lint-and-format-blocks.md)
- ADR-046: [Landmines on New Oxlint Configs](xtarterize/046-landmines-on-new-oxlint-configs.md)
- ADR-047: [Ignore Run State When Saving Backups](xtarterize/047-ignore-run-state-when-saving-backups.md)

### create-xtarter-app

- ADR-002: [Dependency Selection](create-xtarter-app/002-dependency-selection.md)
- ADR-006: [Citty Subcommand Dispatch and Invocation Guard](create-xtarter-app/006-citty-subcommand-dispatch-and-invocation-guard.md)
- ADR-007: [Template Metadata Stays Hand-Maintained Across Mirrors](create-xtarter-app/007-template-metadata-ownership.md)
