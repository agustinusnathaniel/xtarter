---
"xtarterize": patch
---

Fix `check`, `list`, `query`, and `doctor` rejecting `--format json`: the runtime already honored the flag via `resolveRuntimeContext`, but citty rejected it as "Unknown option" because it was missing from the command `args`, leaving stdout empty so `JSON.parse(stdout)` crashed. These commands now declare `...formatArgs` (or `format: formatArg` for query) and route `args.format === 'json'` into the existing `jsonMode` edge, matching `diff`, `init`, `sync`, `add`, `undo`, and `restore`. Additive only — existing `--json` automation is unaffected.
