---
"xtarterize": patch
---

Invalid `--format` values now fail instead of silently falling back to terminal output. Any value other than `terminal` or `json` reports `Invalid --format "<value>": expected "terminal" or "json"` as a machine-readable `{"error","ok":false}` payload on stdout when `--json` is present (including `--format bogus --json`), otherwise as human text on stderr, with exit code 1. Valid `--format json`, `--format terminal`, `--json`, and absent-flag behavior is unchanged. The check runs once in the shared `openRuntime` layer so every command that accepts `--format` is covered.
