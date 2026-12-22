---
"xtarterize": patch
---

Fix the first `git push` failing after `init` because the pre-push hook runs `test` and a new project has none. The generated script is now `vitest run --passWithNoTests`. An existing `test` script is left alone.
