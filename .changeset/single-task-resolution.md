---
"xtarterize": patch
---

Read each task's status, diff, and dependencies in one pass instead of three, so `diff`, `init`, `sync`, and `add` do less file work and a preview always matches the reported status.

- `--timing` now shows real check times during a run (they were always 0ms), and the separate Dry-run column and `dryRunMs` JSON field are gone because there is no separate dry run.
- A task that fails while collecting its dependencies no longer aborts the whole run; it is reported like any other failed check.
- `add <task>` at a workspace root, for a task that normally runs only in packages, now reports the task's real status. A conflict exits 1 with the conflict message; it used to report success with the task skipped.
- Failed checks read `Failed to check <task>: <reason>` in every command's `errors`; `diff` and apply runs used `<task>: <reason>` before.
