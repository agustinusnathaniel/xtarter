---
"xtarterize": patch
---

Fix `CI=1` not turning on quiet mode. Only `CI=true` did, so with `CI=1`, `init`, `sync`, and `add` showed a prompt, applied nothing, and still exited `0`. Both values now behave the same, as documented.
