---
"xtarterize": patch
---

Fix `next build` and `typecheck` failing after `init` because `commitlint.config.ts` imported `@commitlint/types`, which was never installed. The Commitlint task now installs the packages its config uses, which also fixes `czg`. Run `xtarterize sync` to repair an existing project.
