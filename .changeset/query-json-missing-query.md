---
"xtarterize": patch
---

`query` without a query now emits a machine-readable `{"error":"Query required","errors":[...],"ok":false}` payload on stdout in JSON mode (`--json` or `--format json`) with exit code 1, instead of citty printing help to stdout so `JSON.parse(stdout)` crashed.
