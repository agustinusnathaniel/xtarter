---
"xtarterize": patch
---

`restore` without a file path now emits a machine-readable `{"error":"File path required","errors":[...],"ok":false}` payload on stdout in JSON mode (`--json` or `--format json`) with exit code 1, instead of citty printing 17 lines of help to stdout so `JSON.parse(stdout)` crashed. The positional is now `required:false` (matching `add taskId`) so the existing `validateRestoreArgs` envelope runs; terminal behavior keeps exit 1 with the human error on stderr and empty stdout.
