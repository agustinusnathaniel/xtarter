---
"xtarterize": patch
---

Commands that only read, such as `check`, `list`, `diff`, `query`, `doctor`, and `--dry-run`, no longer create or edit the project's `.gitignore`. The `/.xtarterize/` entry is now added when a run is about to save backups. `doctor` can now warn that `.gitignore` is missing, because the command no longer creates it first.
