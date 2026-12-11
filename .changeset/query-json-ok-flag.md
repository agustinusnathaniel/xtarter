---
"xtarterize": patch
---

Fix `query --json` success envelope to include `ok: true`, matching every other JSON envelope (`check`, `list`, `doctor`, `diff`, `run`, `undo`, `restore`) and the `query` failure envelope (`ok: false`). Generic `if (!payload.ok)` automation no longer treats a successful query as a failure.
