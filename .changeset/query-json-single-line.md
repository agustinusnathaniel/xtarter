---
"xtarterize": patch
---

Fix `query --json` breaking line-delimited consumers: `formatQueryResult` now emits compact single-line JSON like every other envelope instead of pretty-printing across many lines.
