---
"xtarterize": patch
---

Fix swallowed task-check failures in the plan/apply/dry-run pipeline: a task whose `check` throws now keeps its `checkError` on the plan entry, is excluded from dry-run scheduling, dependency collection, and apply execution, and forces `ok: false` with the failure surfaced in `errors`. `diff --format json` no longer reports `ok: true` for check failures, and `add --all --include-conflicts` / `init --include-conflicts` no longer apply check-threw tasks.
