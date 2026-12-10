---
"xtarterize": patch
---

Fix check-threw tasks masquerading as ordinary conflicts in selection and display paths: `add --all` now excludes tasks whose `check` threw from the applicable selection (regardless of `--include-conflicts`) and warns naming them, the interactive picker renders a distinct "check failed" hint instead of "conflict" while keeping them unselected, `sync`/`init` exclude them from the actionable set and still report the failure with `ok: false`, and `list`/`check` mark them terminal-side plus an additive `checkError` field in JSON. Plan/apply outcome semantics from #275 are unchanged.
