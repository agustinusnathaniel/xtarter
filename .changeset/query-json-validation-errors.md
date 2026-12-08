---
"xtarterize": patch
---

`query` now reports invalid `--limit` and `--threshold` values as a machine-readable `{"error","ok":false}` payload on stdout when `--json` is active, matching the `restore`/`undo` convention, instead of plain-text stderr with empty stdout.
