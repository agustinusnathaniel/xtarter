---
"xtarterize": patch
---

Fix remaining JSON-stdout contract holes so every `--format json` / `--json` invocation emits exactly one machine-readable object with an `ok` + `errors` envelope: dry-run failures now thread `errors` through the diff payload (`ok: false` with the failure messages instead of an `errors`-less payload), cancellation emits `{ok: false, cancelled: true, message}` on stdout in JSON mode (human `logInfo` path unchanged), and `Effect` runtime failures emit `{ok: false, error, errors}` on stdout in JSON mode (stderr keeps the detailed log). `check`, `list`, `query`, and `doctor` payloads now always carry `errors` (empty on success), and command failures with a single `error` gain the matching `errors` array. Terminal output is unchanged.
