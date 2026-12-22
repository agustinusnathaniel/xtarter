# ADR 030: Command Session Owns the Command Lifecycle

## Status

Accepted

## Date

2026-09-10

## Context

The CLI had four apply and report paths, two flag resolvers, and repeated gitignore and preflight handling. Prompts and exits lived in core, and interactive `add` wrote a run manifest per task, so `undo` restored only the last task.

## Decision

A command session owns open, plan, execute, and report. Commands declare their selection policy, prompts, and output shape; the session runs the lifecycle as an Effect program (ADR 036).

- One outcome carries counts, errors, statuses, diffs, and timing, and one reporter renders it for the terminal or as JSON.
- One output module writes the JSON for every command run, and a lint rule keeps it the only one in the app. The shared invocation guard, which rejects unknown commands and flags before a run starts, writes its own. Each run prints one line that always carries success and errors, and a result that is not successful fails the process. Child processes write to stderr.
- Prompts are injected: an interactive adapter in production, a scripted one in tests. Cancellation is reported, not a thrown exit.
- Opening a session runs preflight once and writes nothing (ADR 047). Doctor opts out of fail-fast preflight.
- Each `add` operation plans and executes once under one run manifest, so `undo` restores the whole operation (ADR 022).

## Rationale

- Injected prompts make interactive flows testable and keep prompt and exit calls out of core.
- Terminal and JSON output render from the same outcome, including preflight failures under `--json`.

## Alternatives Considered

- **Unify report formatting only.** Leaves the duplicated apply paths, flag resolvers, and preflight.
- **A declarative command framework.** More machinery than the commands need; the session boundary is the part that matters.
- **Keep prompts inside commands.** Untestable interactive flows, and exits scattered across core and apps.

## Consequences

- Exit codes are set in one place, and interactive flows run in tests with a scripted prompter.
