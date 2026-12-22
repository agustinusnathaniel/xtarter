---
"xtarterize": patch
---

Add regression coverage for `add --format json` without a task selection: locks in the sealed single-line JSON envelope reporting the interactive-terminal requirement instead of prompting, so automation never hangs and `JSON.parse(stdout)` never crashes.
