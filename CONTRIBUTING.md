# Contributing

Thanks for your interest in contributing to xtarterize!

## Quick Start

Use Node.js 24 or later. From the repository root:

```bash
pnpm install
pnpm check
```

`pnpm check` runs type checking, builds, Ultracite checks, tests, and the
repository rule checks in `scripts/verify-repo.mts` (package boundaries, the
pnpm catalog, ADR format, append-only changelogs, docs command fences). The
pre-push hook runs it too.

## Project Structure

```
packages/core/      # Detection engine, task interface, utilities
packages/patchers/  # JSON/YAML merge, AST patching
packages/tasks/     # All task implementations + templates
apps/xtarterize/     # CLI entry point, commands, UI
apps/docs/          # Documentation site (Astro + Starlight)
test/               # Shared test fixtures and test suites
```

## Adding a New Task

1. Declare the task with `defineTask()` from `packages/tasks/src/factory/define-task.ts`; the `Task` contract in `packages/core/src/_base.ts` is a single interface whose methods return Effects requiring `TaskServices`
2. Create your task file in `packages/tasks/src/<category>/<task>.ts`
3. Import it into `packages/tasks/src/index.ts` and register it in `taskRegistry`
4. Add or update tests only when they provide meaningful regression protection. Extend the nearest existing suite when possible; see [`docs/TESTING.md`](docs/TESTING.md)

A task spec declares metadata, applicability, targets (the files it contributes), actions (effects with no file diff), and dependencies. It resolves once, so status, diffs, apply, and deps cannot disagree. Tasks never write files themselves: the factory does, and a lint rule rejects direct writes from task code.

## Quality Standards

- **Idempotent** - Running twice must produce the same result
- **Non-destructive** - Existing content preserved via deep merge
- **Tested** - Run the relevant existing tests and add coverage when the behavior and regression risk justify it
- **Published skills** - `skills/` ships to users; a test fails when its task or command references drift from the CLI

Read `docs/ADRs/` before making architectural changes. Write a new ADR only when someone reading just the code would reasonably undo your decision; [`docs/ADRs/README.md`](docs/ADRs/README.md) holds the bar and the format.

## Documentation

The documentation site lives in `apps/docs`. Build it with:

```bash
pnpm docs:build
```

Use `pnpm docs:dev` for a local preview.

Package-manager commands in MDX pages use the `AllPackageManagers` component (`type="dlx"` to run remote packages, `type="create"` to scaffold), imported from `@/components/AllPackageManagers.astro`. Keep synopsis signatures, CLI syntax examples, and intentionally package-manager-specific commands as plain code fences.
