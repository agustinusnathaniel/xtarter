---
"xtarterize": patch
---

Fix blocked/empty JSON envelopes dropping `hint` and `message`: `formatRunResult` now preserves the outcome's remediation hint and message alongside `errors` and `ok`, matching the terminal reporter which already surfaces both. Additive only — existing `errors`/`ok` automation is unaffected.
