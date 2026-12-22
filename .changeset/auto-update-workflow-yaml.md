---
"xtarterize": patch
---

Fix the generated `auto-update.yml` workflow being invalid YAML, so GitHub never ran it. An unquoted commit message contained a colon. Existing copies show as a conflict: run `xtarterize sync --include-conflicts --only ci/auto-update`, or quote the `commit-message` and `title` values yourself.
