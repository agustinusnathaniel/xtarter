---
"xtarterize": patch
---

Keep `--json` stdout to exactly one JSON line in two cases that broke it:

- Installing agent skills printed the skills CLI's progress before the JSON. That progress now goes to stderr, with and without `--json`.
- Pressing Ctrl+C while `restore` or `undo` was reading backups could print a second JSON line and exit `1` instead of `0`.
