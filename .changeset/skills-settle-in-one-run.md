---
"xtarterize": patch
---

Fix `check` reporting missing agent skills right after `init`. `context-engineering` and `ci-cd-and-automation` were selected only once `AGENTS.md` or a workflow existed, which `init` itself creates. They are now installed in the same run.
