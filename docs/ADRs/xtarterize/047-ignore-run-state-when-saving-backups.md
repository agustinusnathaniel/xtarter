# ADR-047: Ignore Run State When Saving Backups

**Status:** Accepted
**Date:** 2026-12-22

## Context

Runs that change config files keep backups and a manifest in `.xtarterize/`, which should not be committed. ADR-030 had every command add the entry to the project's `.gitignore` as it opened, so that no command could miss it. That edited projects during checks, listings, and previews, which create nothing to ignore. A CI job that verified a clean tree after a check failed because of the check, and doctor could never report a missing `.gitignore`, because opening had just created one.

## Decision

- Commands that only read leave the project untouched.
- A run that is about to save backups first ensures the project's `.gitignore` has the root-anchored `.xtarterize/` entry. Runs that only install dependencies or run actions save none, so they add no entry. The write is idempotent and best-effort: a failure never blocks the run.

This replaces the part of ADR-030 that added the entry when a session opened.

## Rationale

- Saving backups is the only step that creates the directory, so one place still covers every run that needs the entry.
- The entry goes in before the backups, so undoing a run that edits `.gitignore` keeps it.
- The entry is a side effect of the tool, not a configuration choice, so it is not a task.

## Consequences

- A project without a `.gitignore` gets one on its first run that saves backups. Concurrent runs can append a harmless duplicate entry.
- A new kind of run state saved outside plan execution must ensure the entry itself.

## Alternatives

- **An ignore file inside `.xtarterize/`.** It never touches the project's own file, but tools that read only the root `.gitignore` could pick up the backups.
- **A gitignore task.** Users can skip it at the prompt.
