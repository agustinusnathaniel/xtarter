---
"xtarterize": patch
---

`query` now reports invalid `--limit` and `--threshold` values as a machine-readable `{"error","ok":false}` payload on stdout when `--json` is active, matching the `restore`/`undo` convention, instead of plain-text stderr with empty stdout.

`init --compose` now reports a non-numeric `--threshold` the same way (`{"error","ok":false}` on stdout with `--json`, human stderr otherwise, exit 1). Out-of-range `init --compose --threshold` values are now rejected like `query` (same message, same JSON/terminal reporting), and `--threshold` without `--compose` stays ignored.
